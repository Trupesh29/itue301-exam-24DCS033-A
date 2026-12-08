const validateParcel = (req, res, next) => {
  const { destinationCity, weightKg, serviceType } = req.body;

  if (typeof destinationCity !== 'string' || !destinationCity.trim()) {
    return res.status(400).json({
      success: false,
      message: 'destinationCity is required and must be a non-empty string',
    });
  }

  const numericWeight = Number(weightKg);
  if (
    weightKg === undefined ||
    weightKg === null ||
    weightKg === '' ||
    typeof weightKg === 'boolean' ||
    !Number.isFinite(numericWeight) ||
    numericWeight <= 0
  ) {
    return res.status(400).json({
      success: false,
      message: 'weightKg must be a valid positive number',
    });
  }

  if (serviceType !== undefined && !['standard', 'express'].includes(serviceType)) {
    return res.status(400).json({
      success: false,
      message: 'serviceType must be either "standard" or "express"',
    });
  }

  return next();
};

module.exports = validateParcel;
