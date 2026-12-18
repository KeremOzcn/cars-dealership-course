import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../api';

export default function Login({ ready, onSession }) {
  const navigate = useNavigate();
  const [problem, setProblem] = useState('');
  const [working, setWorking] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setWorking(true);
    setProblem('');
    try {
      onSession(await api('login', { data }));
      navigate('/dealers');
    } catch (error) {
      setProblem(error.message);
    } finally {
      setWorking(false);
    }
  }

  return (
    <main className="form-page">
      <h1>Sign in</h1>
      <form className="panel form-grid" onSubmit={submit}>
        <label>Username<input name="userName" autoComplete="username" maxLength="150" required /></label>
        <label>Password<input type="password" name="password" autoComplete="current-password" required /></label>
        {problem && <p className="form-error" role="alert">{problem}</p>}
        <button className="button" disabled={!ready || working}>Sign in</button>
        <Link to="/register">Create an account</Link>
      </form>
    </main>
  );
}
