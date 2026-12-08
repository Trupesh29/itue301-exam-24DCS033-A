import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function SwiftParcelLogo() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="brand-svg"
    >
      <rect width="28" height="28" rx="7" fill="#2454D6" />
      <path
        d="M14 5.5L21.5 9.6V18.4L14 22.5L6.5 18.4V9.6L14 5.5Z"
        stroke="#FFFFFF"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M6.5 9.6L14 13.7M14 13.7L21.5 9.6M14 13.7V22.5"
        stroke="#FFFFFF"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="20.5" cy="7.5" r="2.5" fill="#93C5FD" />
    </svg>
  );
}

export default function NavBar() {
  const { customer, token, role, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link
          to={token ? (role === 'agent' ? '/agent' : '/my-parcels') : '/'}
          className="brand"
        >
          <SwiftParcelLogo />
          <span className="brand-text">SwiftParcel</span>
        </Link>

        <nav className="nav-links" aria-label="Primary navigation">
          {!token && (
            <Link to="/" className={`nav-link ${pathname === '/' ? 'active' : ''}`}>
              Sign In
            </Link>
          )}
          {token && role === 'customer' && (
            <>
              <Link
                to="/book"
                className={`nav-link ${pathname === '/book' ? 'active' : ''}`}
              >
                Book Parcel
              </Link>
              <Link
                to="/my-parcels"
                className={`nav-link ${pathname === '/my-parcels' ? 'active' : ''}`}
              >
                My Parcels
              </Link>
            </>
          )}
          {token && role === 'agent' && (
            <Link
              to="/agent"
              className={`nav-link ${pathname === '/agent' ? 'active' : ''}`}
            >
              Agent Panel
            </Link>
          )}
          {token && (
            <div className="nav-user">
              <span className="user-pill">
                <span className="user-name">{customer?.name}</span>
                <span className="user-role">{role}</span>
              </span>
              <button type="button" onClick={handleLogout} className="btn btn-outline btn-sm">
                Logout
              </button>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
