import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;

export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('1');
  const [serviceType, setServiceType] = useState('standard');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedParcel, setBookedParcel] = useState(null);

  useEffect(() => {
    let active = true;
    const fetchHubs = async () => {
      try {
        const res = await fetch(`${API_URL}/api/v1/hubs`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to load hubs');
        if (active) {
          const list = data.hubs || [];
          setHubs(list);
          const firstOperational = list.find((h) => h.isOperational);
          if (firstOperational) {
            setOriginHubId(firstOperational._id);
          } else if (list.length > 0) {
            setOriginHubId(list[0]._id);
          }
        }
      } catch (err) {
        if (active) setError(err.message || 'Unable to load hubs. Please refresh.');
      } finally {
        if (active) setHubsLoading(false);
      }
    };
    fetchHubs();
    return () => {
      active = false;
    };
  }, []);

  // Derive estimated charge directly during render (no separate state)
  const numericWeight = Number(weightKg);
  const isWeightValid =
    weightKg !== '' &&
    Number.isFinite(numericWeight) &&
    numericWeight >= 0.1 &&
    numericWeight <= 30;
  const baseCharge = isWeightValid ? 50 + 20 * numericWeight : 0;
  const estimatedCharge =
    baseCharge > 0
      ? Math.round(serviceType === 'express' ? baseCharge * 1.5 : baseCharge)
      : 0;

  const selectedHub = hubs.find((h) => h._id === originHubId);
  const isSelectedHubOffline = selectedHub && !selectedHub.isOperational;
  const confirmedDestination = destinationCity.trim();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setBookedParcel(null);

    if (!originHubId) {
      setError('Please select an origin hub.');
      return;
    }

    if (!confirmedDestination) {
      setError('Please enter a destination city.');
      return;
    }

    if (!isWeightValid) {
      setError('Weight must be between 0.1 kg and 30 kg.');
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch(`${API_URL}/api/v1/parcels`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          originHubId,
          destinationCity: confirmedDestination,
          weightKg: numericWeight,
          serviceType,
        }),
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to book parcel');
      }

      setBookedParcel(data.parcel);
      setDestinationCity('');
      setWeightKg('1');
      setServiceType('standard');
    } catch (err) {
      setError(err.message || 'Booking failed. Please check your connection.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-container">
      <div className="page-intro">
        <h1>Book a parcel</h1>
        <p className="page-subtitle">
          Choose an operational dispatch hub and confirm your shipment details.
        </p>
      </div>

      <div className="booking-workspace">
        <div className="surface-card">
          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          {bookedParcel && (
            <div className="alert alert-success booking-success" role="status">
              <div>
                <strong>Parcel booked</strong>
                <div className="success-meta tabular">
                  Tracking ID: <code>{bookedParcel.trackingId}</code> · Charge: ₹
                  {bookedParcel.charge}
                </div>
              </div>
              <Link to="/my-parcels" className="btn btn-outline btn-sm">
                View My Parcels
              </Link>
            </div>
          )}

          <form onSubmit={handleSubmit} className="form" noValidate>
            <div className="form-group">
              <label htmlFor="originHub">Origin hub</label>
              <select
                id="originHub"
                value={originHubId}
                onChange={(e) => setOriginHubId(e.target.value)}
                disabled={hubsLoading}
                required
              >
                {hubsLoading && <option value="">Loading hubs...</option>}
                {!hubsLoading && hubs.length === 0 && (
                  <option value="">No hubs available</option>
                )}
                {hubs.map((hub) => (
                  <option key={hub._id} value={hub._id}>
                    {hub.name} ({hub.city} - {hub.pincode})
                    {!hub.isOperational ? ' [Offline]' : ''}
                  </option>
                ))}
              </select>
              {isSelectedHubOffline && (
                <span className="field-hint field-hint-warn">
                  This hub is currently offline; the server will reject bookings from it.
                </span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="destinationCity">Destination city</label>
              <input
                id="destinationCity"
                type="text"
                value={destinationCity}
                onChange={(e) => setDestinationCity(e.target.value)}
                placeholder="e.g., Bengaluru"
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="weightKg">Weight (kg)</label>
                <input
                  id="weightKg"
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="30"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  required
                />
                <span className="field-hint">Allowed range: 0.1 to 30 kg</span>
              </div>

              <div className="form-group">
                <label htmlFor="serviceType">Service type</label>
                <select
                  id="serviceType"
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                >
                  <option value="standard">Standard</option>
                  <option value="express">Express (1.5×)</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={submitting || hubsLoading}
            >
              {submitting ? 'Booking parcel...' : 'Confirm booking'}
            </button>
          </form>
        </div>

        <aside className="preview-panel" aria-live="polite">
          <div className="summary-header">
            <h2>Shipment preview</h2>
            <span className={`hub-pill ${isSelectedHubOffline ? 'hub-pill-warn' : 'hub-pill-ok'}`}>
              {selectedHub ? (selectedHub.isOperational ? 'Operational' : 'Offline') : 'Loading'}
            </span>
          </div>

          <dl className="summary-list">
            <div className="summary-row">
              <dt>Origin hub</dt>
              <dd>{selectedHub ? `${selectedHub.name} (${selectedHub.city})` : '—'}</dd>
            </div>
            <div className="summary-row">
              <dt>Destination</dt>
              <dd className={confirmedDestination ? '' : 'muted-value'}>
                {confirmedDestination || 'Waiting for city'}
              </dd>
            </div>
            <div className="summary-row">
              <dt>Weight</dt>
              <dd className="tabular">
                {isWeightValid ? `${numericWeight} kg` : 'Enter 0.1–30 kg'}
              </dd>
            </div>
            <div className="summary-row">
              <dt>Service</dt>
              <dd className="capitalize">{serviceType}</dd>
            </div>
          </dl>

          <div className="formula-box">
            <div className="formula-title">
              {serviceType === 'express' ? 'Express price calculation' : 'Standard price calculation'}
            </div>
            <div className="formula-code tabular">
              {isWeightValid
                ? serviceType === 'express'
                  ? `(₹50 base + ₹20 × ${numericWeight} kg) × 1.5 = ₹${estimatedCharge}`
                  : `₹50 base + ₹20 × ${numericWeight} kg = ₹${estimatedCharge}`
                : '₹50 base + ₹20 per kg (× 1.5 for Express)'}
            </div>
          </div>

          <div className="estimate-banner">
            <span className="estimate-caption">
              {serviceType === 'express' ? 'Express' : 'Standard'} estimate
            </span>
            <strong className="estimate-value tabular">
              Estimated charge: ₹{estimatedCharge}
            </strong>
          </div>
        </aside>
      </div>
    </section>
  );
}
