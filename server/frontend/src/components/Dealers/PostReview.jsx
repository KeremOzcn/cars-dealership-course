import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api';

export default function PostReview({ session }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [dealer, setDealer] = useState(null);
  const [models, setModels] = useState([]);
  const [problem, setProblem] = useState('');
  const [working, setWorking] = useState(false);
  const user = session?.userName;

  useEffect(() => {
    if (!user) return undefined;
    const controller = new AbortController();
    const options = { signal: controller.signal };
    setDealer(null);
    setProblem('');
    Promise.all([api(`dealer/${id}`, options), api('get_cars', options)])
      .then(([details, catalog]) => {
        setDealer(details.dealer[0]);
        setModels(catalog.CarModels);
      }).catch((error) => { if (error.name !== 'AbortError') setProblem(error.message); });
    return () => controller.abort();
  }, [id, user]);

  async function submit(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setWorking(true);
    setProblem('');
    try {
      await api('add_review', { data: { ...data, dealership: id } });
      navigate(`/dealer/${id}`);
    } catch (error) {
      setProblem(error.message);
      setWorking(false);
    }
  }

  return (
    <main className="form-page">
      <Link to={`/dealer/${id}`}>← Back to dealership</Link>
      <h1>Post a review</h1>
      {problem && <p role="alert" className="notice">{problem}</p>}
      {!session && <p role="status">Checking your session…</p>}
      {session && !user && <p><Link to="/login">Sign in</Link> to post a review.</p>}
      {user && dealer && <form className="panel form-grid" onSubmit={submit}>
        <p className="form-dealer">{dealer.full_name}</p>
        <label>Your review<textarea name="review" rows="5" maxLength="1500" required /></label>
        <label>Purchase date<input name="purchase_date" type="date" required /></label>
        <label>Car make, model and year<select name="modelId" defaultValue="" required>
          <option value="" disabled>Choose your car</option>
          {models.map((model) => <option key={model.id} value={model.id}>{model.CarMake} {model.CarModel} · {model.CarYear}</option>)}
        </select></label>
        <button className="button" disabled={working || !models.length}>Post review</button>
      </form>}
    </main>
  );
}
