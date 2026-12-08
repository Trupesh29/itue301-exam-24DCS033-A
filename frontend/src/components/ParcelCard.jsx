const STATUS_COLOR_MAP = {
  booked: '#2563eb',
  'in-transit': '#ea580c',
  'out-for-delivery': '#7c3aed',
  delivered: '#16a34a',
  cancelled: '#6b7280',
};

const STATUS_DESCRIPTION = {
  booked: 'Order confirmed and awaiting dispatch from origin hub.',
  'in-transit': 'Parcel is moving between SwiftParcel sorting hubs.',
  'out-for-delivery': 'Courier agent is out for final delivery.',
  delivered: 'Parcel delivered to recipient.',
  cancelled: 'Booking cancelled by customer.',
};

export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
}) {
  const badgeColor = STATUS_COLOR_MAP[status] || '#6b7280';
  const statusNote = STATUS_DESCRIPTION[status] || '';

  return (
    <article className="parcel-card">
      <div className="parcel-card-top">
        <div className="parcel-identity">
          <span className="tracking-label">Tracking ID</span>
          <h3 className="tracking-id">{trackingId}</h3>
          <p className="status-note">{statusNote}</p>
        </div>

        <div className="badge-group">
          {serviceType === 'express' && <span className="express-tag">EXPRESS</span>}
          <span className="status-badge" style={{ backgroundColor: badgeColor }}>
            {status}
          </span>
        </div>
      </div>

      <div className="parcel-metrics">
        <div className="detail-item">
          <span className="detail-label">Destination</span>
          <span className="detail-value">{destinationCity}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Weight</span>
          <span className="detail-value">{weightKg} kg</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Service</span>
          <span className="detail-value capitalize">{serviceType}</span>
        </div>
        <div className="detail-item detail-item-charge">
          <span className="detail-label">Total Charge</span>
          <span className="detail-value price">₹{charge}</span>
        </div>
      </div>

      {status === 'booked' && (
        <div className="parcel-card-actions">
          <span className="cancel-hint">Booked parcels can be cancelled before dispatch.</span>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => onCancel(trackingId)}
          >
            Cancel Parcel
          </button>
        </div>
      )}
    </article>
  );
}
