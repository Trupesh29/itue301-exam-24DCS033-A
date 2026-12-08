const STEPS = [
  { key: 'booked', label: 'Booked' },
  { key: 'in-transit', label: 'In transit' },
  { key: 'out-for-delivery', label: 'Out for delivery' },
  { key: 'delivered', label: 'Delivered' },
];

export default function ProgressTracker({ status }) {
  if (status === 'cancelled') {
    return (
      <div className="tracker-cancelled" role="status" aria-label="Shipment cancelled">
        <span className="tracker-cancelled-dot" aria-hidden="true" />
        <span>Shipment cancelled</span>
      </div>
    );
  }

  const activeIndex = STEPS.findIndex((s) => s.key === status);

  return (
    <ol className="progress-tracker" aria-label={`Shipment progress: ${status}`}>
      {STEPS.map((step, idx) => {
        const isDone = activeIndex > idx || (activeIndex === 3 && idx === 3);
        const isCurrent = activeIndex === idx && status !== 'delivered';
        return (
          <li
            key={step.key}
            className={`tracker-step ${isDone ? 'done' : ''} ${isCurrent ? 'current' : ''}`.trim()}
          >
            <div className="tracker-node-row">
              <span className="tracker-dot" aria-hidden="true" />
              {idx < STEPS.length - 1 && (
                <span
                  className={`tracker-line ${activeIndex > idx ? 'filled' : ''}`.trim()}
                  aria-hidden="true"
                />
              )}
            </div>
            <span className="tracker-label">{step.label}</span>
          </li>
        );
      })}
    </ol>
  );
}
