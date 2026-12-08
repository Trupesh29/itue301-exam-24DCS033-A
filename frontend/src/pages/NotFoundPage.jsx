import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NotFoundPage() {
  const { token, role } = useAuth();
  const homePath = token ? (role === 'agent' ? '/agent' : '/my-parcels') : '/';

  return (
    <section className="page-container">
      <div className="state-box empty-state not-found-box">
        <h1>Page not found</h1>
        <p className="card-subtitle">
          The page you requested does not exist or may have moved.
        </p>
        <Link to={homePath} className="btn btn-primary">
          {token ? 'Back to dashboard' : 'Back to sign in'}
        </Link>
      </div>
    </section>
  );
}
