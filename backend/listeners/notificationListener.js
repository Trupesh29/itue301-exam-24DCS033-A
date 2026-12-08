const parcelEvents = require('../events/parcelEvents');

let registered = false;

const registerNotificationListener = () => {
  if (registered) return;
  registered = true;

  parcelEvents.on('parcel-booked', ({ trackingId, destinationCity, customerEmail }) => {
    try {
      const startTime = new Date().toISOString();
      console.log(
        `[NOTIFY] start ${startTime} - Sending SMS for parcel ${trackingId} to ${customerEmail} (Destination: ${destinationCity})`
      );

      setTimeout(() => {
        try {
          const doneTime = new Date().toISOString();
          console.log(
            `[NOTIFY] done ${doneTime} - SMS sent for parcel ${trackingId} to ${customerEmail}`
          );
        } catch (innerErr) {
          console.error('[NOTIFY] error during simulated SMS completion:', innerErr.message);
        }
      }, 2000);
    } catch (err) {
      console.error('[NOTIFY] listener error:', err.message);
    }
  });
};

module.exports = { registerNotificationListener };
