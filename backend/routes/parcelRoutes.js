const express = require('express');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const Customer = require('../models/Customer');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');
const { calculateCharge } = require('../utils/charge');
const parcelEvents = require('../events/parcelEvents');

const router = express.Router();

const NEXT_STATUS = {
  booked: 'in-transit',
  'in-transit': 'out-for-delivery',
  'out-for-delivery': 'delivered',
};

const generateTrackingId = () => {
  const timePart = Date.now().toString(36).toUpperCase();
  const randPart = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `SP${timePart}${randPart}`;
};

// POST /api/v1/parcels (customer only)
router.post(
  '/',
  authGuard,
  authorize('customer'),
  validateParcel,
  async (req, res, next) => {
    try {
      const { originHubId, destinationCity, weightKg, serviceType = 'standard' } = req.body;

      if (!originHubId) {
        return res.status(400).json({
          success: false,
          message: 'originHubId is required',
        });
      }

      const hub = await Hub.findById(originHubId);
      if (!hub) {
        return res.status(400).json({
          success: false,
          message: 'Selected origin hub does not exist',
        });
      }

      if (!hub.isOperational) {
        return res.status(400).json({
          success: false,
          message: `Origin hub "${hub.name}" is currently not operational`,
        });
      }

      // Authoritative server-side charge calculation (ignores any client-supplied charge)
      const authoritativeCharge = calculateCharge(weightKg, serviceType);
      const trackingId = generateTrackingId();

      const parcel = await Parcel.create({
        trackingId,
        customerId: req.user.id,
        originHubId: hub._id,
        destinationCity: destinationCity.trim(),
        weightKg: Number(weightKg),
        serviceType,
        charge: authoritativeCharge,
        status: 'booked',
      });

      const customer = await Customer.findById(req.user.id).select('email').lean();
      parcelEvents.emit('parcel-booked', {
        trackingId: parcel.trackingId,
        destinationCity: parcel.destinationCity,
        customerEmail: customer ? customer.email : 'unknown',
      });

      return res.status(201).json({
        success: true,
        parcel,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/v1/parcels/my (customer only)
router.get('/my', authGuard, authorize('customer'), async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city')
      .lean();

    return res.status(200).json({
      success: true,
      parcels,
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/v1/parcels/:id/cancel (authenticated owner only)
router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found',
      });
    }

    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: only the parcel owner can cancel this parcel',
      });
    }

    if (parcel.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel parcel in "${parcel.status}" status; only booked parcels can be cancelled`,
      });
    }

    const updated = await Parcel.findOneAndUpdate(
      { _id: parcel._id, status: 'booked' },
      { $set: { status: 'cancelled' } },
      { new: true }
    ).populate('originHubId', 'name city');

    if (!updated) {
      return res.status(409).json({
        success: false,
        message: 'Parcel status changed concurrently; cancellation aborted',
      });
    }

    return res.status(200).json({
      success: true,
      parcel: updated,
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/v1/parcels/:id/status (agent only, sequential forward transitions)
router.patch('/:id/status', authGuard, authorize('agent'), async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found',
      });
    }

    if (parcel.status === 'delivered' || parcel.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: `Cannot update status of a ${parcel.status} parcel`,
      });
    }

    const expectedNext = NEXT_STATUS[parcel.status];
    if (req.body.status && req.body.status !== expectedNext) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from "${parcel.status}" to "${req.body.status}". Next valid status is "${expectedNext}"`,
      });
    }

    // Atomic conditional update prevents a stale request from overwriting a newer status
    const updated = await Parcel.findOneAndUpdate(
      { _id: parcel._id, status: parcel.status },
      { $set: { status: expectedNext } },
      { new: true }
    ).populate('originHubId', 'name city');

    if (!updated) {
      return res.status(409).json({
        success: false,
        message: 'Concurrent status update detected; please refresh and retry',
      });
    }

    return res.status(200).json({
      success: true,
      parcel: updated,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
