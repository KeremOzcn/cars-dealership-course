import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../api';

export default function Register({ ready, onSession }) {
  const navigate = useNavigate();
  const [problem, setProblem] = useState('');
  const [working, setWorking] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setWorking(true);
    setProblem('');
    try {
      onSession(await api('register', { data }));
      navigate('/dealers');
    } catch (error) {
      setProblem(error.message);
    } finally {
      setWorking(false);
    }
  }

  return (
    <main className="form-page">
      <h1>Create an account</h1>
      <form className="panel form-grid" onSubmit={submit}>
        <label>Username<input name="userName" autoComplete="username" maxLength="150" required /></label>
        <label>First Name<input name="firstName" autoComplete="given-name" maxLength="150" required /></label>
        <label>Last Name<input name="lastName" autoComplete="family-name" maxLength="150" required /></label>
        <label>Email<input type="email" name="email" autoComplete="email" maxLength="254" required /></label>
        <label>Password<input type="password" name="password" autoComplete="new-password" minLength="8" required /></label>
        {problem && <p className="form-error" role="alert">{problem}</p>}
        <button className="button" disabled={!ready || working}>Register</button>
        <Link to="/login">Already have an account? Sign in</Link>
      </form>
    </main>
  );
}
