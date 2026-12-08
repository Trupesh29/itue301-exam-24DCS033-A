import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest, UnauthorizedError } from '../utils/api';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import StatusBadge from '../components/ui/StatusBadge';

export default function AgentPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcelId, setParcelId] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [statusError, setStatusError] = useState('');
  const [updatedStatus, setUpdatedStatus] = useState('');
  const [updating, setUpdating] = useState(false);

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [togglingHubId, setTogglingHubId] = useState(null);
  const [hubError, setHubError] = useState('');

  const fetchHubs = useCallback(async () => {
    setHubsLoading(true);
    setHubError('');
    try {
      const data = await apiRequest('/api/v1/hubs', {
        fallbackError: 'Unable to load hubs',
      });
      setHubs(data.hubs || []);
    } catch (err) {
      setHubError(err.message || 'Unable to load hubs');
    } finally {
      setHubsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHubs();
  }, [fetchHubs]);

  const handleAdvanceStatus = async (e) => {
    e.preventDefault();
    if (updating || !parcelId.trim()) return;
    setStatusMessage('');
    setStatusError('');
    setUpdatedStatus('');
    setUpdating(true);

    try {
      const data = await apiRequest(`/api/v1/parcels/${parcelId.trim()}/status`, {
        method: 'PATCH',
        token,
        body: {},
        fallbackError: 'Status update failed',
      });

      setStatusMessage(`Parcel ${data.parcel.trackingId} updated.`);
      setUpdatedStatus(data.parcel.status);
      setParcelId('');
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        logout({ expired: true });
        navigate('/');
        return;
      }
      setStatusError(err.message || 'Failed to update status');
    } finally {
      setUpdating(false);
    }
  };

  const handleToggleHub = async (hubId) => {
    if (togglingHubId) return;
    setHubError('');
    setTogglingHubId(hubId);
    try {
      const data = await apiRequest(`/api/v1/hubs/${hubId}`, {
        method: 'PATCH',
        token,
        fallbackError: 'Hub toggle failed',
      });

      setHubs((prev) => prev.map((h) => (h._id === data.hub._id ? data.hub : h)));
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        logout({ expired: true });
        navigate('/');
        return;
      }
      setHubError(err.message || 'Failed to toggle hub');
    } finally {
      setTogglingHubId(null);
    }
  };

  return (
    <section className="page-container">
      <div className="page-intro">
        <h1>Agent operations panel</h1>
        <p className="subtitle">
          Advance parcel delivery statuses and manage hub availability.
        </p>
      </div>

      <div className="agent-grid">
        <div className="surface-card">
          <h2>Advance parcel status</h2>
          <p className="subtitle">
            Moves a parcel to its next stage (Booked → In transit → Out for delivery → Delivered).
          </p>

          {statusError && (
            <div className="alert alert-error" role="alert">
              {statusError}
            </div>
          )}
          {statusMessage && (
            <div className="alert alert-success agent-status-result" role="status">
              <span>{statusMessage}</span>
              {updatedStatus && <StatusBadge status={updatedStatus} />}
            </div>
          )}

          <form onSubmit={handleAdvanceStatus} className="form">
            <Input
              id="parcelId"
              label="Parcel ID"
              type="text"
              value={parcelId}
              onChange={(e) => setParcelId(e.target.value)}
              placeholder="Paste parcel ID (e.g., 675...)"
              required
            />
            <Button type="submit" variant="primary" loading={updating}>
              {updating ? 'Updating...' : 'Advance to next status'}
            </Button>
          </form>
        </div>

        <div className="surface-card">
          <h2>Hub availability controls</h2>
          <p className="subtitle">Toggling a hub clears the server hub cache.</p>

          {hubError && (
            <div className="alert alert-error alert-with-action" role="alert">
              <span>{hubError}</span>
              <Button variant="outline" size="sm" onClick={fetchHubs}>
                Retry
              </Button>
            </div>
          )}

          {hubsLoading ? (
            <p className="subtitle">Loading hubs...</p>
          ) : hubs.length === 0 ? (
            <p className="subtitle">No hubs found.</p>
          ) : (
            <ul className="hub-list">
              {hubs.map((hub) => (
                <li key={hub._id} className="hub-item">
                  <div>
                    <strong>{hub.name}</strong>
                    <div className="hub-meta tabular">
                      {hub.city} · {hub.pincode}
                    </div>
                  </div>
                  <Button
                    variant={hub.isOperational ? 'outline' : 'primary'}
                    size="sm"
                    loading={togglingHubId === hub._id}
                    onClick={() => handleToggleHub(hub._id)}
                  >
                    {togglingHubId === hub._id
                      ? 'Updating...'
                      : hub.isOperational
                        ? 'Available (disable)'
                        : 'Offline (enable)'}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
