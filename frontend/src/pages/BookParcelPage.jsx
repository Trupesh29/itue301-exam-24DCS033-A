import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest, copyToClipboard, UnauthorizedError } from '../utils/api';
import { calculateEstimatedCharge } from '../utils/pricing';
import ShippingLabelPreview from '../components/ShippingLabelPreview';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Toast from '../components/ui/Toast';

export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [hubsError, setHubsError] = useState('');
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('1');
  const [serviceType, setServiceType] = useState('standard');

  const [touched, setTouched] = useState({ destination: false, weight: false });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedParcel, setBookedParcel] = useState(null);
  const [toastMsg, setToastMsg] = useState('');

  const fetchHubs = useCallback(async () => {
    setHubsLoading(true);
    setHubsError('');
    try {
      const data = await apiRequest('/api/v1/hubs', {
        fallbackError: 'Failed to load hubs',
      });
      const list = data.hubs || [];
      setHubs(list);
      const firstOperational = list.find((h) => h.isOperational);
      if (firstOperational) {
        setOriginHubId(firstOperational._id);
      } else if (list.length > 0) {
        setOriginHubId(list[0]._id);
      }
    } catch (err) {
      setHubsError(err.message || 'Unable to load hubs. Please try again.');
    } finally {
      setHubsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHubs();
  }, [fetchHubs]);

  // Derive prices directly during render using the single shared helper (no separate state)
  const numericWeight = Number(weightKg);
  const isWeightValid =
    weightKg !== '' &&
    Number.isFinite(numericWeight) &&
    numericWeight >= 0.1 &&
    numericWeight <= 30;

  const standardPrice = calculateEstimatedCharge(weightKg, 'standard');
  const expressPrice = calculateEstimatedCharge(weightKg, 'express');
  const estimatedCharge = serviceType === 'express' ? expressPrice : standardPrice;

  const confirmedDestination = destinationCity.trim();
  const destinationError =
    touched.destination && !confirmedDestination ? 'Enter a destination city.' : '';
  const weightError =
    touched.weight && !isWeightValid ? 'Weight must be between 0.1 and 30 kg.' : '';

  const selectedHub = hubs.find((h) => h._id === originHubId);
  const isSelectedHubOffline = selectedHub && !selectedHub.isOperational;

  const handleCopyTrackingId = async () => {
    if (!bookedParcel?.trackingId) return;
    const msg = await copyToClipboard(bookedParcel.trackingId);
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2500);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setTouched({ destination: true, weight: true });
    setError('');
    setBookedParcel(null);

    if (!originHubId) {
      setError('Please select an origin hub.');
      return;
    }

    if (!confirmedDestination || !isWeightValid) {
      return;
    }

    setSubmitting(true);

    try {
      const data = await apiRequest('/api/v1/parcels', {
        method: 'POST',
        token,
        body: {
          originHubId,
          destinationCity: confirmedDestination,
          weightKg: numericWeight,
          serviceType,
        },
        fallbackError: 'Failed to book parcel',
      });

      setBookedParcel(data.parcel);
      setDestinationCity('');
      setWeightKg('1');
      setServiceType('standard');
      setTouched({ destination: false, weight: false });
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        logout({ expired: true });
        navigate('/');
        return;
      }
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
          Enter shipment details to generate your SwiftParcel shipping label.
        </p>
      </div>

      <div className="booking-grid">
        <div className="surface-card">
          {hubsError && (
            <div className="alert alert-error alert-with-action" role="alert">
              <span>{hubsError}</span>
              <Button variant="outline" size="sm" onClick={fetchHubs}>
                Retry
              </Button>
            </div>
          )}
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
              <div className="booking-success-actions">
                <Button variant="outline" size="sm" onClick={handleCopyTrackingId}>
                  Copy ID
                </Button>
                <Link to="/my-parcels" className="btn btn-primary btn-sm">
                  View my parcels
                </Link>
              </div>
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
                  This hub is currently offline; bookings from it will be rejected.
                </span>
              )}
            </div>

            <div className="form-row">
              <Input
                id="destinationCity"
                label="Destination city"
                type="text"
                value={destinationCity}
                onChange={(e) => setDestinationCity(e.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, destination: true }))}
                placeholder="e.g., Bengaluru"
                error={destinationError}
                required
              />

              <Input
                id="weightKg"
                label="Weight (kg)"
                type="number"
                step="0.1"
                min="0.1"
                max="30"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, weight: true }))}
                hint="0.1 to 30 kg"
                error={weightError}
                required
              />
            </div>

            <fieldset className="service-fieldset">
              <legend className="service-legend">Service type</legend>
              <div className="service-cards">
                <label
                  className={`service-card ${serviceType === 'standard' ? 'selected' : ''}`}
                >
                  <input
                    type="radio"
                    name="serviceType"
                    value="standard"
                    checked={serviceType === 'standard'}
                    onChange={() => setServiceType('standard')}
                    className="sr-only"
                  />
                  <div className="service-card-top">
                    <span className="service-name">Standard</span>
                    <span className="service-price tabular">
                      {isWeightValid ? `₹${standardPrice}` : '—'}
                    </span>
                  </div>
                  <span className="service-desc">₹50 base + ₹20 per kg</span>
                </label>

                <label
                  className={`service-card ${serviceType === 'express' ? 'selected' : ''}`}
                >
                  <input
                    type="radio"
                    name="serviceType"
                    value="express"
                    checked={serviceType === 'express'}
                    onChange={() => setServiceType('express')}
                    className="sr-only"
                  />
                  <div className="service-card-top">
                    <span className="service-name">
                      Express <span className="express-tag">Priority</span>
                    </span>
                    <span className="service-price tabular">
                      {isWeightValid ? `₹${expressPrice}` : '—'}
                    </span>
                  </div>
                  <span className="service-desc">1.5× Standard rate</span>
                </label>
              </div>
            </fieldset>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={submitting}
              disabled={hubsLoading}
            >
              {submitting ? 'Booking parcel...' : 'Confirm booking'}
            </Button>
          </form>
        </div>

        <ShippingLabelPreview
          selectedHub={selectedHub}
          destinationCity={confirmedDestination}
          weightKg={numericWeight}
          isWeightValid={isWeightValid}
          serviceType={serviceType}
          estimatedCharge={estimatedCharge}
        />
      </div>

      <Toast message={toastMsg} onDismiss={() => setToastMsg('')} />
    </section>
  );
}
