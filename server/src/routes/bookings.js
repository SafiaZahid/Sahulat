const router = require('express').Router();
const mongoose = require('mongoose');
const { Booking, Provider, User, Payment, Transaction } = require('../models');
const { protect, requireRole, bookingAccess } = require('../middleware/auth');
const nextTracking = require('../utils/tracking');
const { notify } = require('../utils/notify');
const { emitToUser } = require('../utils/socket');
const { todayPK, populateBooking } = require('../utils/slots');
const wrap = require('../utils/wrap');

const TRANSITIONS = {
  Requested: ['Accepted', 'Cancelled'],
  Accepted: ['On the way', 'Cancelled'],
  'On the way': ['In Progress', 'Cancelled'],
  'In Progress': ['Completed'],
  Completed: [],
  Cancelled: [],
};
const UR = { Accepted: 'قبول کر لی گئی', 'On the way': 'راستے میں', 'In Progress': 'کام جاری ہے', Completed: 'مکمل', Cancelled: 'منسوخ' };

router.use(protect);

/* Create booking (customer) */
router.post(
  '/',
  requireRole('customer'),
  wrap(async (req, res) => {
    const { providerId, date, slotStart, address, notes } = req.body;
    if (!mongoose.isValidObjectId(providerId)) return res.status(400).json({ message: 'Invalid provider' });
    if (typeof date !== 'string' || typeof slotStart !== 'string') return res.status(400).json({ message: 'Date and slot are required' });
    if (date < todayPK()) return res.status(400).json({ message: 'Cannot book a past date' });
    const provider = await Provider.findOne({ _id: providerId, status: 'approved' });
    if (!provider) return res.status(404).json({ message: 'Provider not found or not verified' });
    const slot = provider.availability.find((s) => s.date === date && s.start === slotStart);
    if (!slot) return res.status(400).json({ message: 'That slot is not offered by this provider' });

    const tracking = await nextTracking();
    let booking;
    try {
      booking = await Booking.create({
        tracking,
        customer: req.user._id,
        provider: provider._id,
        providerUser: provider.user,
        category: provider.category,
        area: req.user.area || provider.area,
        city: req.user.city || provider.city,
        address: typeof address === 'string' ? address : undefined,
        notes: typeof notes === 'string' ? notes : undefined,
        scheduledDate: date,
        slotStart,
        slotEnd: slot.end,
        price: provider.price,
        slotKey: `${provider._id}|${date}|${slotStart}`,
        statusHistory: [{ status: 'Requested', at: new Date(), by: req.user._id, byRole: 'customer' }],
      });
    } catch (e) {
      if (e.code === 11000) return res.status(409).json({ message: 'This slot was just booked by someone else. Pick another.' });
      throw e;
    }
    await notify(provider.user, {
      title: `New job request ${tracking}`,
      body: `${req.user.name} · ${booking.area || booking.city} · ${date} ${slotStart}`,
      titleUr: `نئی جاب درخواست ${tracking}`,
      bodyUr: `${req.user.name} · ${booking.area || booking.city} · ${date} ${slotStart}`,
      type: 'job',
      booking: booking._id,
    });
    emitToUser(String(provider.user), 'job:new', { bookingId: booking._id, tracking });
    res.status(201).json({ booking });
  })
);

/* List (scoped by role) */
router.get(
  '/',
  wrap(async (req, res) => {
    const filter = {};
    if (req.user.role === 'customer') filter.customer = req.user._id;
    else if (req.user.role === 'provider') filter.providerUser = req.user._id;
    if (req.query.status) filter.status = String(req.query.status);
    const bookings = await populateBooking(Booking.find(filter).sort('-createdAt').limit(200));
    res.json({ bookings });
  })
);

router.get(
  '/:id',
  bookingAccess,
  wrap(async (req, res) => {
    const b = await populateBooking(Booking.findById(req.booking._id)).populate('payment');
    res.json({ booking: b, actorRole: req.actorRole });
  })
);

/* Status transition (append-only history) */
router.patch(
  '/:id/status',
  bookingAccess,
  wrap(async (req, res) => {
    const { status, note } = req.body;
    const b = req.booking;
    const role = req.actorRole;
    if (!TRANSITIONS[status] ) return res.status(400).json({ message: 'Invalid status' });
    if (!TRANSITIONS[b.status].includes(status)) return res.status(409).json({ message: `Cannot move from "${b.status}" to "${status}"` });
    if (role === 'customer' && !(status === 'Cancelled' && ['Requested', 'Accepted'].includes(b.status))) {
      return res.status(403).json({ message: 'Customers can only cancel before the provider is on the way' });
    }
    b.status = status;
    b.statusHistory.push({ status, at: new Date(), by: req.user._id, byRole: role, note: typeof note === 'string' ? note.slice(0, 200) : undefined });
    if (status === 'Cancelled') b.slotKey = undefined; // frees the slot
    await b.save();

    if (status === 'Cancelled' && b.paymentStatus === 'paid') await refund(b);

    const payload = { bookingId: b._id, tracking: b.tracking, status };
    if (role === 'customer') {
      await notify(b.providerUser, { title: `Booking ${b.tracking} cancelled`, body: 'The customer cancelled this job.', titleUr: `بکنگ ${b.tracking} منسوخ`, bodyUr: 'گاہک نے یہ جاب منسوخ کر دی۔', type: 'booking', booking: b._id });
    } else {
      await notify(b.customer, { title: `Booking ${b.tracking}: ${status}`, body: `Your booking is now "${status}".`, titleUr: `بکنگ ${b.tracking}: ${UR[status]}`, bodyUr: `آپ کی بکنگ اب "${UR[status]}" ہے۔`, type: 'booking', booking: b._id });
    }
    emitToUser(String(b.customer), 'booking:update', payload);
    emitToUser(String(b.providerUser), 'booking:update', payload);
    res.json({ booking: b });
  })
);

async function refund(b) {
  const pay = await Payment.findById(b.payment);
  if (!pay || pay.status !== 'succeeded') return;
  const cust = await User.findByIdAndUpdate(b.customer, { $inc: { walletBalance: b.price } }, { new: true });
  await Transaction.create({ user: b.customer, type: 'refund', direction: 'credit', amount: b.price, balanceAfter: cust.walletBalance, booking: b._id, description: `Refund ${b.tracking}` });
  const prov = await User.findOneAndUpdate({ _id: b.providerUser, walletBalance: { $gte: b.price } }, { $inc: { walletBalance: -b.price } }, { new: true });
  if (prov) await Transaction.create({ user: b.providerUser, type: 'refund-debit', direction: 'debit', amount: b.price, balanceAfter: prov.walletBalance, booking: b._id, description: `Refund ${b.tracking}` });
  pay.status = 'refunded';
  await pay.save();
  b.paymentStatus = 'refunded';
  await b.save();
}

/* Receipt (owner/provider/admin) */
router.get(
  '/:id/receipt',
  bookingAccess,
  wrap(async (req, res) => {
    const b = await populateBooking(Booking.findById(req.booking._id)).populate('payment');
    const clientUrl = (process.env.CLIENT_URL || 'http://localhost:3000').split(',')[0];
    res.json({
      receipt: {
        receiptNo: b.payment?.receiptNo || null,
        tracking: b.tracking,
        category: b.category,
        customer: b.customer?.name,
        provider: b.provider?.user?.name,
        providerTitle: b.provider?.title,
        verified: b.provider?.status === 'approved',
        scheduledDate: b.scheduledDate,
        slot: `${b.slotStart}${b.slotEnd ? '–' + b.slotEnd : ''}`,
        amount: b.price,
        currency: 'PKR',
        paymentStatus: b.paymentStatus,
        method: b.payment?.method,
        paidAt: b.payment?.createdAt,
        simulated: true,
        trackUrl: `${clientUrl}/track/${b.tracking}`,
      },
    });
  })
);

module.exports = router;
