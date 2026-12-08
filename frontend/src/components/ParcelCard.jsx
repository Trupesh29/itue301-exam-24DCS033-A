const STATUS_COLOR_MAP = {
  booked: '#2454D6',
  'in-transit': '#9A5B00',
  'out-for-delivery': '#7144A5',
  delivered: '#2F7A6B',
  cancelled: '#46606F',
};

const PROGRESS_STEPS = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
  cancelling = false,
}) {
  const badgeColor = STATUS_COLOR_MAP[status] || '#46606F';
  const activeStepIndex = PROGRESS_STEPS.indexOf(status);

  return (
    <article className="parcel-card">
      <div className="parcel-card-top">
        <div>
          <span className="tracking-label">Tracking ID</span>
          <h3 className="tracking-id tabular">{trackingId}</h3>
        </div>

        <div className="badge-group">
          {serviceType === 'express' && <span className="express-tag">EXPRESS</span>}
          <span className="status-badge" style={{ backgroundColor: badgeColor }}>
            {status}
          </span>
        </div>
      </div>

      {status === 'cancelled' ? (
        <div className="status-cancelled-bar">Status: Cancelled</div>
      ) : (
        <div className="status-stepper" aria-label={`Status progression: ${status}`}>
          {PROGRESS_STEPS.map((step, idx) => {
            const reached = activeStepIndex >= idx;
            return (
              <div key={step} className={`stepper-item ${reached ? 'reached' : ''}`}>
                <span
                  className="stepper-dot"
                  style={reached ? { backgroundColor: badgeColor } : undefined}
                />
                <span>{step}</span>
              </div>
            );
          })}
        </div>
      )}

      <div className="parcel-metrics">
        <div className="detail-item">
          <span className="detail-label">Destination</span>
          <span className="detail-value">{destinationCity}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Weight</span>
          <span className="detail-value tabular">{weightKg} kg</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Service</span>
          <span className="detail-value capitalize">{serviceType}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Charge</span>
          <span className="detail-value price tabular">₹{charge}</span>
        </div>
      </div>

      {status === 'booked' && (
        <div className="parcel-card-actions">
          <span className="cancel-hint">You can cancel before dispatch.</span>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            disabled={cancelling}
            onClick={() => onCancel(trackingId)}
          >
            {cancelling ? 'Cancelling...' : 'Cancel'}
          </button>
        </div>
      )}
    </article>
  );
}
