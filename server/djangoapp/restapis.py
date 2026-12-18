from urllib.parse import quote

import requests
from django.conf import settings


class ServiceUnavailable(Exception):
    pass


def request_json(base_url, endpoint, *, payload=None, expected_type=dict, headers=None):
    url = f"{base_url.rstrip('/')}/{endpoint}"
    try:
        if payload is None:
            response = requests.get(url, headers=headers, timeout=(3, 8))
        else:
            response = requests.post(url, json=payload, headers=headers, timeout=(3, 8))
        response.raise_for_status()
        result = response.json()
    except (requests.RequestException, ValueError) as exc:
        raise ServiceUnavailable(endpoint) from exc
    if not isinstance(result, expected_type):
        raise ServiceUnavailable(endpoint)
    return result


def dealer_headers():
    return {"X-Dealer-Token": settings.DEALER_API_TOKEN} if settings.DEALER_API_TOKEN else {}


def get_request(endpoint, *parts):
    path = "/".join((endpoint, *(quote(str(part), safe="") for part in parts)))
    return request_json(settings.DEALER_API_URL, path, expected_type=list, headers=dealer_headers())


def analyze_review_sentiments(text):
    result = request_json(settings.SENTIMENT_URL, "analyze", payload={"text": text})
    sentiment = result.get("sentiment")
    if sentiment not in ("positive", "negative", "neutral"):
        raise ServiceUnavailable("analyze")
    return sentiment


def post_review(payload):
    return request_json(settings.DEALER_API_URL, "insert_review", payload=payload, headers=dealer_headers())
