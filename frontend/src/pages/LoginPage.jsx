import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;

const FLOW_STEPS = [
  {
    step: '01',
    title: 'Book from an operational hub',
    detail: 'Choose an active dispatch hub, destination city, weight, and Standard or Express service.',
  },
  {
    step: '02',
    title: 'Receive an instant tracking ID',
    detail: 'Server-verified pricing locks in your charge and returns a unique SwiftParcel tracking ID.',
  },
  {
    step: '03',
    title: 'Track status & manage bookings',
    detail: 'Filter shipments by status in My Parcels or cancel booked orders before dispatch.',
  },
];

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (token) {
      navigate(role === 'agent' ? '/agent' : '/my-parcels', { replace: true });
    }
  }, [token, role, navigate]);

  const switchMode = (registerMode) => {
    setIsRegister(registerMode);
    setError('');
    setSuccessMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError('');
    setSuccessMsg('');

    if (isRegister && !name.trim()) {
      setError('Full name is required.');
      return;
    }
    if (!email.trim() || !password) {
      setError('Email and password are required.');
      return;
    }
    if (isRegister && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);

    try {
      const endpoint = isRegister ? '/api/v1/auth/register' : '/api/v1/auth/login';
      const payload = isRegister
        ? { name: name.trim(), email: email.trim(), password, phone: phone.trim() }
        : { email: email.trim(), password };

      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Authentication failed');
      }

      if (isRegister) {
        setSuccessMsg('Customer account created. Sign in below to continue.');
        setIsRegister(false);
        setPassword('');
      } else {
        login(data.customer, data.token);
        navigate(data.customer.role === 'agent' ? '/agent' : '/my-parcels');
      }
    } catch (err) {
      setError(err.message || 'Unable to reach the server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="auth-layout">
      <div className="auth-story">
        <span className="auth-eyebrow">Courier Booking &amp; Tracking</span>
        <h1>Ship parcels with transparent rates and clear status tracking.</h1>
        <p className="auth-lead">
          Book from operational hubs, receive an instant tracking ID, and manage parcel status.
        </p>

        <svg
          className="story-graphic"
          width="100%"
          height="54"
          viewBox="0 0 360 54"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <rect x="1" y="1" width="358" height="52" rx="12" fill="#FFFDFC" stroke="#E5DFDA" />
          <circle cx="38" cy="27" r="9" fill="#EAF0FF" stroke="#2454D6" strokeWidth="2" />
          <path d="M53 27H165" stroke="#C5D5FC" strokeWidth="2" strokeDasharray="5 4" />
          <rect x="167" y="15" width="26" height="24" rx="6" fill="#2454D6" />
          <path d="M174 23H186M174 28H183" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M199 27H307" stroke="#C5D5FC" strokeWidth="2" strokeDasharray="5 4" />
          <circle cx="322" cy="27" r="9" fill="#DFF0EA" stroke="#2F7A6B" strokeWidth="2" />
        </svg>

        <ol className="flow-list">
          {FLOW_STEPS.map((item) => (
            <li key={item.step} className="flow-item">
              <span className="flow-step tabular">{item.step}</span>
              <div>
                <div className="flow-title">{item.title}</div>
                <div className="flow-detail">{item.detail}</div>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div className="surface-card auth-card">
        <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={!isRegister}
            className={`auth-tab ${!isRegister ? 'active' : ''}`}
            onClick={() => switchMode(false)}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isRegister}
            className={`auth-tab ${isRegister ? 'active' : ''}`}
            onClick={() => switchMode(true)}
          >
            Register
          </button>
        </div>

        <h2 className="auth-card-title">
          {isRegister ? 'Create Customer Account' : 'Sign In to SwiftParcel'}
        </h2>
        <p className="card-subtitle">
          {isRegister
            ? 'Public registration creates a customer account.'
            : 'Enter your registered email and password.'}
        </p>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}
        {successMsg && (
          <div className="alert alert-success" role="status">
            {successMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="form" noValidate>
          {isRegister && (
            <>
              <div className="form-group">
                <label htmlFor="name">Full Name</label>
                <input
                  id="name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="phone">Phone Number</label>
                <input
                  id="phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                />
              </div>
            </>
          )}

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              minLength={6}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
            {loading ? 'Please wait...' : isRegister ? 'Create Account' : 'Sign In'}
          </button>
        </form>
      </div>
    </section>
  );
}
