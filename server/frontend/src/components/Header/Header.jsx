import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';

export default function Header({ user, signOut }) {
  const navigate = useNavigate();
  const [problem, setProblem] = useState('');
  const [working, setWorking] = useState(false);

  async function logout() {
    setWorking(true);
    setProblem('');
    try {
      await signOut();
      navigate('/');
    } catch (error) {
      setProblem(error.message);
    } finally {
      setWorking(false);
    }
  }

  return (
    <header className="site-header">
      <nav className="site-nav" aria-label="Main navigation">
        <Link to="/" className="brand"><span className="brand-mark" aria-hidden="true">CD</span> Cars Dealership</Link>
        <div className="nav-links">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/dealers">Dealerships</NavLink>
          <a href="/about">About Us</a>
          <a href="/contact">Contact Us</a>
        </div>
        <div className="nav-account">
          {user ? <><span className="account-name">{user}</span><button className="button secondary" disabled={working} onClick={logout}>Sign out</button></> :
            <><Link to="/login">Sign in</Link><Link className="button" to="/register">Register</Link></>}
        </div>
      </nav>
      {problem && <p className="notice" role="alert">{problem}</p>}
    </header>
  );
}
