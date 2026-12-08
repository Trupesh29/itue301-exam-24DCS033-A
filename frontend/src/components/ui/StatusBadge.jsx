const STATUS_CONFIG = {
  booked: { label: 'Booked', className: 'status-pill-booked' },
  'in-transit': { label: 'In transit', className: 'status-pill-transit' },
  'out-for-delivery': { label: 'Out for delivery', className: 'status-pill-ofd' },
  delivered: { label: 'Delivered', className: 'status-pill-delivered' },
  cancelled: { label: 'Cancelled', className: 'status-pill-cancelled' },
};

export default function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || {
    label: status || 'Unknown',
    className: 'status-pill-cancelled',
  };

  return <span className={`status-pill ${cfg.className}`}>{cfg.label}</span>;
}
