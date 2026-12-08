import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';

const API_URL = import.meta.env.VITE_API_URL;

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState({ name: false, email: false, password: false });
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
    setShowPassword(false);
    setTouched({ name: false, email: false, password: false });
  };

  const nameError = isRegister && touched.name && !name.trim() ? 'Enter your full name.' : '';
  const emailError =
    touched.email && (!email.trim() || !email.includes('@'))
      ? 'Enter a valid email address.'
      : '';
  const passwordError =
    touched.password && (!password || (isRegister && password.length < 6))
      ? isRegister
        ? 'Password must be at least 6 characters.'
        : 'Enter your password.'
      : '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setTouched({ name: true, email: true, password: true });
    setError('');
    setSuccessMsg('');

    if (isRegister && !name.trim()) return;
    if (!email.trim() || !email.includes('@')) return;
    if (!password || (isRegister && password.length < 6)) return;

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
        setSuccessMsg('Account created. Sign in below to continue.');
        setIsRegister(false);
        setPassword('');
        setShowPassword(false);
        setTouched({ name: false, email: false, password: false });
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
        <span className="auth-eyebrow">SwiftParcel Courier</span>
        <h1>Book parcels and track every delivery step.</h1>
        <p className="auth-lead">
          Choose an operational hub, see your price before booking, and manage active shipments
          from one place.
        </p>

        <div className="example-route-card" aria-label="Example parcel route">
          <div className="example-route-header">
            <span className="example-tag">Example route</span>
            <span className="example-caption">Sample shipment flow</span>
          </div>
          <div className="example-route-steps">
            <div className="example-stop">
              <span className="example-dot example-dot-origin" aria-hidden="true" />
              <div>
                <strong>Origin</strong>
                <span>Dispatch hub</span>
              </div>
            </div>
            <div className="example-connector" aria-hidden="true" />
            <div className="example-stop">
              <span className="example-dot example-dot-transit" aria-hidden="true" />
              <div>
                <strong>In transit</strong>
                <span>On the way</span>
              </div>
            </div>
            <div className="example-connector" aria-hidden="true" />
            <div className="example-stop">
              <span className="example-dot example-dot-dest" aria-hidden="true" />
              <div>
                <strong>Destination</strong>
                <span>Delivered</span>
              </div>
            </div>
          </div>
        </div>

        <ol className="flow-list">
          <li className="flow-item">
            <span className="flow-step tabular">01</span>
            <div>
              <div className="flow-title">Book with clear pricing</div>
              <div className="flow-detail">Compare Standard and Express rates before you confirm.</div>
            </div>
          </li>
          <li className="flow-item">
            <span className="flow-step tabular">02</span>
            <div>
              <div className="flow-title">Manage your parcels</div>
              <div className="flow-detail">Copy tracking IDs, filter by status, or cancel booked orders.</div>
            </div>
          </li>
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
            Sign in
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
          {isRegister ? 'Create customer account' : 'Sign in to SwiftParcel'}
        </h2>
        <p className="card-subtitle">
          {isRegister
            ? 'Register as a customer to book and track parcels.'
            : 'Enter your email and password to continue.'}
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
            <div className="form-row">
              <Input
                id="name"
                label="Full name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, name: true }))}
                placeholder="Your full name"
                error={nameError}
                required
              />

              <Input
                id="phone"
                label="Phone number"
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit number"
              />
            </div>
          )}

          <Input
            id="email"
            label="Email address"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
            placeholder="you@example.com"
            error={emailError}
            required
          />

          <Input
            id="password"
            label="Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
            placeholder="Minimum 6 characters"
            error={passwordError}
            required
            rightSlot={
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            }
          />

          <Button type="submit" variant="primary" size="lg" loading={loading}>
            {loading ? 'Please wait...' : isRegister ? 'Create account' : 'Sign in'}
          </Button>
        </form>
      </div>
    </section>
  );
}
