import { useEffect, useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import { api } from './api';
import Header from './components/Header/Header';
import Login from './components/Login/Login';
import Register from './components/Register/Register';
import Dealers from './components/Dealers/Dealers';
import Dealer from './components/Dealers/Dealer';
import PostReview from './components/Dealers/PostReview';

export default function App() {
  const [session, setSession] = useState(null);
  const [problem, setProblem] = useState('');

  async function loadSession() {
    setProblem('');
    try {
      setSession(await api('session'));
    } catch (error) {
      setProblem(error.message);
    }
  }

  useEffect(() => { loadSession(); }, []);

  async function signOut() {
    await api('logout', { data: {} });
    await loadSession();
  }

  return (
    <>
      <Header user={session?.userName} signOut={signOut} />
      {problem && <p className="notice" role="alert">{problem} <button onClick={loadSession}>Retry</button></p>}
      <Routes>
        <Route path="/" element={<Dealers user={session?.userName} home />} />
        <Route path="/dealers" element={<Dealers user={session?.userName} />} />
        <Route path="/dealer/:id" element={<Dealer user={session?.userName} />} />
        <Route path="/postreview/:id" element={<PostReview session={session} />} />
        <Route path="/login" element={<Login ready={Boolean(session)} onSession={setSession} />} />
        <Route path="/register" element={<Register ready={Boolean(session)} onSession={setSession} />} />
      </Routes>
    </>
  );
}
