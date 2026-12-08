import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;

export default function AgentPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcelId, setParcelId] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [statusError, setStatusError] = useState('');
  const [updating, setUpdating] = useState(false);

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [togglingHubId, setTogglingHubId] = useState(null);
  const [hubError, setHubError] = useState('');

  useEffect(() => {
    let active = true;
    const fetchHubs = async () => {
      try {
        const res = await fetch(`${API_URL}/api/v1/hubs`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Unable to load hubs');
        if (active) setHubs(data.hubs || []);
      } catch (err) {
        if (active) setHubError(err.message || 'Unable to load hubs');
      } finally {
        if (active) setHubsLoading(false);
      }
    };
    fetchHubs();
    return () => {
      active = false;
    };
  }, []);

  const handleAdvanceStatus = async (e) => {
    e.preventDefault();
    if (updating || !parcelId.trim()) return;
    setStatusMessage('');
    setStatusError('');
    setUpdating(true);

    try {
      const res = await fetch(`${API_URL}/api/v1/parcels/${parcelId.trim()}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({}),
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Status update failed');
      }

      setStatusMessage(
        `Parcel ${data.parcel.trackingId} advanced to "${data.parcel.status}".`
      );
      setParcelId('');
    } catch (err) {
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
      const res = await fetch(`${API_URL}/api/v1/hubs/${hubId}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Hub toggle failed');

      setHubs((prev) => prev.map((h) => (h._id === data.hub._id ? data.hub : h)));
    } catch (err) {
      setHubError(err.message || 'Failed to toggle hub');
    } finally {
      setTogglingHubId(null);
    }
  };

  return (
    <section className="page-container">
      <div className="page-intro">
        <h1>Agent Operations Panel</h1>
        <p className="subtitle">
          Advance parcel delivery statuses and manage hub operational availability.
        </p>
      </div>

      <div className="agent-grid">
        <div className="card">
          <h2>Advance Parcel Status</h2>
          <p className="subtitle">
            Moves a parcel to its next sequential stage (booked → in-transit → out-for-delivery →
            delivered).
          </p>

          {statusError && (
            <div className="alert alert-error" role="alert">
              {statusError}
            </div>
          )}
          {statusMessage && (
            <div className="alert alert-success" role="status">
              {statusMessage}
            </div>
          )}

          <form onSubmit={handleAdvanceStatus} className="form">
            <div className="form-group">
              <label htmlFor="parcelId">Parcel MongoDB ID</label>
              <input
                id="parcelId"
                type="text"
                value={parcelId}
                onChange={(e) => setParcelId(e.target.value)}
                placeholder="Paste parcel _id (e.g., 675...)"
                required
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={updating}>
              {updating ? 'Updating...' : 'Advance to Next Status'}
            </button>
          </form>
        </div>

        <div className="card">
          <h2>Hub Operational Controls</h2>
          <p className="subtitle">Toggling a hub invalidates the server hub cache.</p>

          {hubError && (
            <div className="alert alert-error" role="alert">
              {hubError}
            </div>
          )}

          {hubsLoading ? (
            <p className="subtitle">Loading hubs...</p>
          ) : (
            <ul className="hub-list">
              {hubs.map((hub) => (
                <li key={hub._id} className="hub-item">
                  <div>
                    <strong>{hub.name}</strong>
                    <div className="hub-meta">
                      {hub.city} · {hub.pincode}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={togglingHubId === hub._id}
                    className={`btn btn-sm ${hub.isOperational ? 'btn-outline' : 'btn-primary'}`}
                    onClick={() => handleToggleHub(hub._id)}
                  >
                    {togglingHubId === hub._id
                      ? 'Updating...'
                      : hub.isOperational
                        ? 'Operational (Disable)'
                        : 'Offline (Enable)'}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
