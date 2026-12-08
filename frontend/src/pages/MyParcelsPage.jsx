import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ParcelCard from '../components/ParcelCard';

const API_URL = import.meta.env.VITE_API_URL;
const STATUS_FILTERS = ['All', 'booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [cancellingId, setCancellingId] = useState(null);
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(() => {
    let active = true;

    const loadParcels = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`${API_URL}/api/v1/parcels/my`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (res.status === 401) {
          logout();
          navigate('/');
          return;
        }

        if (!res.ok) {
          throw new Error('Failed to load parcels');
        }

        const data = await res.json();
        if (active) {
          setParcels(data.parcels || []);
        }
      } catch {
        if (active) {
          setError('Unable to load your parcels. Please try again.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadParcels();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  const handleCancel = async (trackingId) => {
    if (cancellingId) return;
    setActionError('');
    const target = parcels.find((p) => p.trackingId === trackingId);
    if (!target) return;

    setCancellingId(trackingId);
    try {
      const res = await fetch(`${API_URL}/api/v1/parcels/${target._id}/cancel`, {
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
      if (!res.ok) {
        throw new Error(data.message || 'Unable to cancel parcel');
      }

      setParcels((prev) =>
        prev.map((p) => (p._id === data.parcel._id ? data.parcel : p))
      );
    } catch (err) {
      setActionError(err.message || 'Failed to cancel parcel');
    } finally {
      setCancellingId(null);
    }
  };

  const filteredParcels =
    statusFilter === 'All'
      ? parcels
      : parcels.filter((parcel) => parcel.status === statusFilter);

  const activeCount = parcels.filter((p) =>
    ['booked', 'in-transit', 'out-for-delivery'].includes(p.status)
  ).length;
  const deliveredCount = parcels.filter((p) => p.status === 'delivered').length;

  const gridClass =
    filteredParcels.length === 1 ? 'parcel-grid parcel-grid-single' : 'parcel-grid';

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1>My Parcels</h1>
          <p className="page-subtitle">
            Review your booked shipments, filter by status, or cancel booked parcels.
          </p>
        </div>

        <div className="header-controls">
          <div className="filter-control">
            <label htmlFor="statusFilter">Filter by status</label>
            <select
              id="statusFilter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              {STATUS_FILTERS.map((status) => (
                <option key={status} value={status}>
                  {status === 'All' ? 'All statuses' : status}
                </option>
              ))}
            </select>
          </div>
          <Link to="/book" className="btn btn-primary btn-sm">
            + Book Parcel
          </Link>
        </div>
      </div>

      {!loading && !error && parcels.length > 0 && (
        <div className="overview-strip" aria-label="Parcel summary">
          <div className="overview-item">
            <span className="overview-label">Total parcels</span>
            <strong className="overview-value tabular">{parcels.length}</strong>
          </div>
          <div className="overview-item">
            <span className="overview-label">Active</span>
            <strong className="overview-value tabular">{activeCount}</strong>
          </div>
          <div className="overview-item">
            <span className="overview-label">Delivered</span>
            <strong className="overview-value tabular">{deliveredCount}</strong>
          </div>
        </div>
      )}

      {actionError && (
        <div className="alert alert-error" role="alert">
          {actionError}
        </div>
      )}

      {loading && <div className="state-box">Loading your parcels...</div>}

      {!loading && error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {!loading && !error && parcels.length === 0 && (
        <div className="state-box empty-state">
          <h2>No parcels booked yet</h2>
          <p className="card-subtitle">
            You haven&apos;t booked any shipments yet. Create your first booking to track it here.
          </p>
          <Link to="/book" className="btn btn-primary">
            Book a Parcel
          </Link>
        </div>
      )}

      {!loading && !error && parcels.length > 0 && filteredParcels.length === 0 && (
        <div className="state-box empty-state">
          <h2>No matching parcels</h2>
          <p className="card-subtitle">
            No parcels currently have status &ldquo;{statusFilter}&rdquo;.
          </p>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => setStatusFilter('All')}
          >
            Show All Parcels
          </button>
        </div>
      )}

      {!loading && !error && filteredParcels.length > 0 && (
        <div className={gridClass}>
          {filteredParcels.map((parcel) => (
            <ParcelCard
              key={parcel._id}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              cancelling={cancellingId === parcel.trackingId}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </section>
  );
}
