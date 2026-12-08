import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Button from './ui/Button';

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
      <rect width="28" height="28" rx="6" fill="#1F4FD8" />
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
      <circle cx="20.5" cy="7.5" r="2.5" fill="#FFB703" />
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
              Sign in
            </Link>
          )}
          {token && role === 'customer' && (
            <>
              <Link
                to="/book"
                className={`nav-link ${pathname === '/book' ? 'active' : ''}`}
              >
                Book parcel
              </Link>
              <Link
                to="/my-parcels"
                className={`nav-link ${pathname === '/my-parcels' ? 'active' : ''}`}
              >
                My parcels
              </Link>
            </>
          )}
          {token && role === 'agent' && (
            <Link
              to="/agent"
              className={`nav-link ${pathname === '/agent' ? 'active' : ''}`}
            >
              Agent panel
            </Link>
          )}
          {token && (
            <div className="nav-user">
              <span className="user-pill">
                <span className="user-name">{customer?.name}</span>
                <span className="user-role">{role}</span>
              </span>
              <Button variant="outline" size="sm" onClick={handleLogout}>
                Logout
              </Button>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
