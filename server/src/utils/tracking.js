const { Counter } = require('../models');

// Generates SH-<year>-<0001> using an atomic counter per year
module.exports = async function nextTracking() {
  const year = new Date().getFullYear();
  const c = await Counter.findByIdAndUpdate(`booking-${year}`, { $inc: { seq: 1 } }, { new: true, upsert: true });
  return `SH-${year}-${String(c.seq).padStart(4, '0')}`;
};
