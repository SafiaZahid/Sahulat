const { Booking } = require('../models');

// Today in Pakistan time, YYYY-MM-DD
const todayPK = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' });

// Free (future, not already booked) slots for a provider document
async function freeSlots(provider) {
  const today = todayPK();
  const booked = await Booking.find({
    provider: provider._id,
    status: { $ne: 'Cancelled' },
    scheduledDate: { $gte: today },
  }).select('scheduledDate slotStart');
  const taken = new Set(booked.map((b) => `${b.scheduledDate}|${b.slotStart}`));
  const availability = Array.isArray(provider.availability) ? provider.availability : [];
  return availability
    .filter((s) => s.date >= today && !taken.has(`${s.date}|${s.start}`))
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
}

const populateBooking = (q) =>
  q
    .populate('customer', 'name area city')
    .populate({ path: 'provider', select: 'title category rating status user area city', populate: { path: 'user', select: 'name' } });

module.exports = { todayPK, freeSlots, populateBooking };
