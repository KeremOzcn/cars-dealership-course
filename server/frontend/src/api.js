function csrfToken() {
  return document.cookie.split('; ')
    .find((cookie) => cookie.startsWith('csrftoken='))?.split('=')[1] || '';
}

export async function api(path, { data, signal } = {}) {
  const options = { signal };
  if (data) {
    options.method = 'POST';
    options.headers = {
      'Content-Type': 'application/json',
      'X-CSRFToken': csrfToken(),
    };
    options.body = JSON.stringify(data);
  }
  const response = await fetch(`/djangoapp/${path}`, options);
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    throw new Error(result?.error || 'Request failed. Please try again.');
  }
  return result;
}
