import Button from './ui/Button';
import ProgressTracker from './ui/ProgressTracker';
import StatusBadge from './ui/StatusBadge';

export default function ParcelCard({
  trackingId,
  originCity,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
  onCopy,
  cancelling = false,
}) {
  return (
    <article className="parcel-card">
      <div className="parcel-card-top">
        <div className="parcel-id-block">
          <span className="tracking-label">Tracking ID</span>
          <div className="tracking-id-row">
            <h3 className="tracking-id tabular">{trackingId}</h3>
            {onCopy && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onCopy(trackingId)}
                aria-label={`Copy tracking ID ${trackingId}`}
              >
                Copy
              </Button>
            )}
          </div>
        </div>

        <StatusBadge status={status} />
      </div>

      <div className="parcel-route-row">
        <span className="route-city-inline">{originCity || 'Origin hub'}</span>
        <span className="route-arrow-inline" aria-hidden="true">
          →
        </span>
        <span className="route-city-inline">{destinationCity}</span>
      </div>

      <ProgressTracker status={status} />

      <div className="parcel-metrics">
        <div className="detail-item">
          <span className="detail-label">Weight</span>
          <span className="detail-value tabular">{weightKg} kg</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Service</span>
          <span className="detail-value service-value-row">
            <span className="capitalize">{serviceType}</span>
            {serviceType === 'express' && <span className="express-tag">Express</span>}
          </span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Charge</span>
          <span className="detail-value price tabular">₹{charge}</span>
        </div>
      </div>

      {status === 'booked' && (
        <div className="parcel-card-actions">
          <span className="cancel-hint">You can cancel before dispatch.</span>
          <Button
            variant="outline-danger"
            size="sm"
            loading={cancelling}
            onClick={() => onCancel(trackingId)}
          >
            {cancelling ? 'Cancelling...' : 'Cancel'}
          </Button>
        </div>
      )}
    </article>
  );
}
