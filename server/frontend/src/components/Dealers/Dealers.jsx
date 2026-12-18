import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../../api';

export default function Dealers({ user, home }) {
  const [params, setParams] = useSearchParams();
  const state = params.get('state') || '';
  const [states, setStates] = useState([]);
  const [dealers, setDealers] = useState(null);
  const [problem, setProblem] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    api('get_dealers', { signal: controller.signal })
      .then(({ dealers }) => setStates([...new Set(dealers.map((dealer) => dealer.state))].sort()))
      .catch((error) => { if (error.name !== 'AbortError') setProblem(error.message); });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setDealers(null);
    setProblem('');
    const path = state ? `get_dealers/${encodeURIComponent(state)}` : 'get_dealers';
    api(path, { signal: controller.signal })
      .then(({ dealers }) => setDealers(dealers))
      .catch((error) => { if (error.name !== 'AbortError') setProblem(error.message); });
    return () => controller.abort();
  }, [state]);

  return (
    <main className="page">
      {home && (
        <section className="hero">
          <div className="hero-copy">
            <h1>Find a dealership near you</h1>
            <p>Browse locations across the United States and see what customers say before you visit.</p>
            <a className="button" href="#dealerships">Find a dealership</a>
          </div>
          <img src="/static/car_dealership.jpg" alt="Cars on display at a dealership" />
        </section>
      )}
      <section id="dealerships" className="dealer-list">
        <div className="section-heading">
          {home ? <h2>Dealerships</h2> : <h1>Dealerships</h1>}
          <label className="filter">Filter by state
            <select value={state} onChange={(event) => setParams(event.target.value ? { state: event.target.value } : {})}>
              <option value="">All states</option>
              {state && !states.includes(state) && <option value={state}>{state}</option>}
              {states.map((option) => <option key={option}>{option}</option>)}
            </select>
          </label>
        </div>
        {problem && <p className="notice" role="alert">{problem}</p>}
        {!problem && !dealers && <p role="status">Loading dealerships…</p>}
        {dealers && <p className="result-count">{dealers.length} {dealers.length === 1 ? 'dealership' : 'dealerships'}</p>}
        {dealers?.length > 0 && (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Dealership</th><th>City</th><th>State</th><th>Address</th>{user && <th>Review</th>}</tr></thead>
              <tbody>{dealers.map((dealer) => (
                <tr key={dealer.id}>
                  <td><Link to={`/dealer/${dealer.id}`}>{dealer.full_name}</Link></td>
                  <td>{dealer.city}</td><td>{dealer.state}</td><td>{dealer.address}</td>
                  {user && <td><Link to={`/postreview/${dealer.id}`}>Review dealer</Link></td>}
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
