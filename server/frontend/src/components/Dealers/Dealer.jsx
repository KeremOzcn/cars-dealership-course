import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../api';

export default function Dealer({ user }) {
  const { id } = useParams();
  const [dealer, setDealer] = useState(null);
  const [reviews, setReviews] = useState(null);
  const [problem, setProblem] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    setDealer(null);
    setReviews(null);
    setProblem('');
    Promise.all([
      api(`dealer/${id}`, options),
      api(`reviews/dealer/${id}`, options),
    ]).then(([details, feedback]) => {
      setDealer(details.dealer[0]);
      setReviews(feedback.reviews);
    }).catch((error) => { if (error.name !== 'AbortError') setProblem(error.message); });
    return () => controller.abort();
  }, [id]);

  return (
    <main className="page">
      <Link to="/dealers">← All dealerships</Link>
      {problem && <p className="notice" role="alert">{problem}</p>}
      {!problem && !dealer && <p role="status">Loading dealership…</p>}
      {dealer && (
        <>
          <div className="section-heading dealer-heading">
            <div><h1>{dealer.full_name}</h1><p>{dealer.address}, {dealer.city}, {dealer.state} {dealer.zip}</p></div>
            {user ? <Link className="button" to={`/postreview/${id}`}>Post a review</Link> : <Link to="/login">Sign in to post a review</Link>}
          </div>
          <h2>Customer reviews</h2>
          {!reviews.length && <p>No reviews yet.</p>}
          <div className="review-grid">
            {reviews.map((review) => <article className="panel review-card" key={review.id}>
              <header><strong>{review.name}</strong>{review.sentiment && <span className={`sentiment ${review.sentiment}`}>{review.sentiment}</span>}</header>
              <p>{review.review}</p>
              <small>{review.car_year} {review.car_make} {review.car_model}</small>
            </article>)}
          </div>
        </>
      )}
    </main>
  );
}
