import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ParcelCard from '../components/ParcelCard';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import Toast from '../components/ui/Toast';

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
  const [confirmTrackingId, setConfirmTrackingId] = useState(null);
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMsg, setToastMsg] = useState('');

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

  const handleCopy = async (trackingId) => {
    try {
      await navigator.clipboard.writeText(trackingId);
      setToastMsg(`Copied ${trackingId}`);
      setTimeout(() => setToastMsg(''), 2500);
    } catch {
      setToastMsg('Unable to copy automatically.');
      setTimeout(() => setToastMsg(''), 2500);
    }
  };

  const handleConfirmCancel = async () => {
    if (!confirmTrackingId || cancellingId) return;
    const target = parcels.find((p) => p.trackingId === confirmTrackingId);
    if (!target) {
      setConfirmTrackingId(null);
      return;
    }

    setActionError('');
    setCancellingId(confirmTrackingId);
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
      setConfirmTrackingId(null);
      setToastMsg(`Parcel ${data.parcel.trackingId} cancelled.`);
      setTimeout(() => setToastMsg(''), 2500);
    } catch (err) {
      setActionError(err.message || 'Failed to cancel parcel');
      setConfirmTrackingId(null);
    } finally {
      setCancellingId(null);
    }
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredParcels = parcels.filter((parcel) => {
    const matchesStatus = statusFilter === 'All' || parcel.status === statusFilter;
    if (!matchesStatus) return false;
    if (!normalizedQuery) return true;
    const idMatch = parcel.trackingId?.toLowerCase().includes(normalizedQuery);
    const destMatch = parcel.destinationCity?.toLowerCase().includes(normalizedQuery);
    const originMatch = parcel.originHubId?.city?.toLowerCase().includes(normalizedQuery);
    return idMatch || destMatch || originMatch;
  });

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
          <h1>My parcels</h1>
          <p className="page-subtitle">
            Track your shipments, search by ID or city, or cancel booked parcels.
          </p>
        </div>

        <Link to="/book" className="btn btn-primary btn-sm">
          + Book parcel
        </Link>
      </div>

      {!loading && !error && parcels.length > 0 && (
        <>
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

          <div className="parcels-toolbar">
            <Input
              id="parcelSearch"
              label="Search by tracking ID or city"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="e.g., SPMX or Bengaluru"
              className="toolbar-search"
            />

            <div className="filter-control toolbar-filter">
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
          </div>
        </>
      )}

      {actionError && (
        <div className="alert alert-error" role="alert">
          {actionError}
        </div>
      )}

      {loading && (
        <div className="parcel-grid" aria-label="Loading parcels">
          {[1, 2].map((n) => (
            <div key={n} className="skeleton-card" aria-hidden="true">
              <div className="skeleton-line skeleton-w-50" />
              <div className="skeleton-line skeleton-w-80" />
              <div className="skeleton-line skeleton-h-40" />
            </div>
          ))}
        </div>
      )}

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
            Book a parcel
          </Link>
        </div>
      )}

      {!loading && !error && parcels.length > 0 && filteredParcels.length === 0 && (
        <div className="state-box empty-state">
          <h2>No matching parcels</h2>
          <p className="card-subtitle">
            No parcels match your current search or status filter.
          </p>
          <Button
            variant="outline"
            onClick={() => {
              setStatusFilter('All');
              setSearchQuery('');
            }}
          >
            Reset filters
          </Button>
        </div>
      )}

      {!loading && !error && filteredParcels.length > 0 && (
        <div className={gridClass}>
          {filteredParcels.map((parcel) => (
            <ParcelCard
              key={parcel._id}
              trackingId={parcel.trackingId}
              originCity={parcel.originHubId?.city || parcel.originHubId?.name}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              cancelling={cancellingId === parcel.trackingId}
              onCopy={handleCopy}
              onCancel={(id) => setConfirmTrackingId(id)}
            />
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(confirmTrackingId)}
        title="Cancel this parcel?"
        onClose={() => {
          if (!cancellingId) setConfirmTrackingId(null);
        }}
        footer={
          <>
            <Button
              variant="outline"
              disabled={Boolean(cancellingId)}
              onClick={() => setConfirmTrackingId(null)}
            >
              Keep parcel
            </Button>
            <Button
              variant="danger"
              loading={Boolean(cancellingId)}
              onClick={handleConfirmCancel}
            >
              {cancellingId ? 'Cancelling...' : 'Confirm cancellation'}
            </Button>
          </>
        }
      >
        <p>
          Are you sure you want to cancel parcel{' '}
          <strong className="tabular">{confirmTrackingId}</strong>? This cannot be undone.
        </p>
      </Modal>

      <Toast message={toastMsg} onDismiss={() => setToastMsg('')} />
    </section>
  );
}
