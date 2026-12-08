require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Hub = require('../models/Hub');

const SEED_HUBS = [
  {
    name: 'Ahmedabad Central Hub',
    city: 'Ahmedabad',
    pincode: '380001',
    isOperational: true,
  },
  {
    name: 'Mumbai Western Hub',
    city: 'Mumbai',
    pincode: '400001',
    isOperational: true,
  },
  {
    name: 'Delhi North Hub',
    city: 'New Delhi',
    pincode: '110001',
    isOperational: true,
  },
  {
    name: 'Surat Maintenance Hub',
    city: 'Surat',
    pincode: '395003',
    isOperational: false,
  },
];

const seedHubs = async () => {
  await connectDB();

  for (const hubData of SEED_HUBS) {
    await Hub.findOneAndUpdate(
      { name: hubData.name, pincode: hubData.pincode },
      { $set: hubData },
      { upsert: true, new: true, runValidators: true }
    );
  }

  const count = await Hub.countDocuments();
  console.log(`Seed complete. Total hubs in database: ${count}`);
  await mongoose.disconnect();
};

seedHubs().catch((err) => {
  console.error('Failed to seed hubs:', err.message);
  process.exit(1);
});
