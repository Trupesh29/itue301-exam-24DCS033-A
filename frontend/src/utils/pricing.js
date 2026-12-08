/**
 * Authoritative client-side estimate matching backend calculateCharge.
 * Server remains authoritative on POST /api/v1/parcels.
 */
export function calculateEstimatedCharge(weightKg, serviceType = 'standard') {
  const numericWeight = Number(weightKg);
  if (!Number.isFinite(numericWeight) || numericWeight < 0.1 || numericWeight > 30) {
    return 0;
  }
  const base = 50 + 20 * numericWeight;
  const total = serviceType === 'express' ? base * 1.5 : base;
  return Math.round(total);
}
