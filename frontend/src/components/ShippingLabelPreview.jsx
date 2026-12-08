export default function ShippingLabelPreview({
  selectedHub,
  destinationCity,
  weightKg,
  isWeightValid,
  serviceType,
  estimatedCharge,
}) {
  return (
    <aside className="shipping-label" aria-live="polite">
      <div className="label-header">
        <span className="label-brand">SwiftParcel shipping label</span>
        <span className="label-service capitalize">{serviceType}</span>
      </div>

      <div className="label-route">
        <div className="route-point">
          <span className="route-caption">From</span>
          <strong className="route-city">
            {selectedHub ? selectedHub.city : 'Select hub'}
          </strong>
          <span className="route-sub">
            {selectedHub ? `${selectedHub.name} (${selectedHub.pincode})` : '—'}
          </span>
        </div>
        <div className="route-line-visual" aria-hidden="true">
          <span className="route-dot" />
          <span className="route-dash" />
          <span className="route-dot route-dot-end" />
        </div>
        <div className="route-point route-point-right">
          <span className="route-caption">To</span>
          <strong className={`route-city ${destinationCity ? '' : 'muted-value'}`}>
            {destinationCity || 'Not entered yet'}
          </strong>
          <span className="route-sub">
            {destinationCity ? 'Recipient city' : 'Type a city in the form'}
          </span>
        </div>
      </div>

      <div className="label-specs">
        <div>
          <span className="spec-caption">Weight</span>
          <strong className="spec-value tabular">
            {isWeightValid ? `${weightKg} kg` : '—'}
          </strong>
        </div>
        <div>
          <span className="spec-caption">Service</span>
          <strong className="spec-value capitalize">{serviceType}</strong>
        </div>
      </div>

      <div className="label-breakdown">
        <span className="spec-caption">Price breakdown</span>
        <div className="breakdown-line tabular">
          {isWeightValid
            ? serviceType === 'express'
              ? `(₹50 base + ₹20 × ${weightKg} kg) × 1.5`
              : `₹50 base + ₹20 × ${weightKg} kg`
            : 'Enter a valid weight (0.1–30 kg)'}
        </div>
      </div>

      <div className="label-total">
        <span className="label-total-caption">Estimated charge</span>
        <strong className="label-total-amount tabular">₹{estimatedCharge}</strong>
      </div>
    </aside>
  );
}
