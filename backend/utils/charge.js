const calculateCharge = (weightKg, serviceType = 'standard') => {
  const base = 50 + 20 * Number(weightKg);
  const total = serviceType === 'express' ? base * 1.5 : base;
  return Math.round(total);
};

module.exports = { calculateCharge };
