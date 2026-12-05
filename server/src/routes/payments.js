const router = require('express').Router();
const mongoose = require('mongoose');
const { Booking, User, Payment, Transaction } = require('../models');
const { protect, requireRole } = require('../middleware/auth');
const { notify } = require('../utils/notify');
const wrap = require('../utils/wrap');

router.use(protect);

/* ----- Wallet ----- */
router.get(
  '/wallet',
  wrap(async (req, res) => {
    const transactions = await Transaction.find({ user: req.user._id }).sort('-createdAt').limit(100);
    res.json({ balance: req.user.walletBalance, transactions, simulated: true });
  })
);

router.post(
  '/wallet/topup',
  wrap(async (req, res) => {
    const amount = Math.floor(Number(req.body.amount));
    if (!Number.isFinite(amount) || amount < 100 || amount > 100000) return res.status(400).json({ message: 'Top-up must be between Rs 100 and Rs 100,000' });
    const u = await User.findByIdAndUpdate(req.user._id, { $inc: { walletBalance: amount } }, { new: true });
    await Transaction.create({ user: u._id, type: 'topup', direction: 'credit', amount, balanceAfter: u.walletBalance, description: 'Simulated wallet top-up' });
    res.json({ balance: u.walletBalance });
  })
);

/* ----- Pay for a booking (idempotent) ----- */
router.post(
  '/payments',
  requireRole('customer'),
  wrap(async (req, res) => {
    const key = String(req.get('Idempotency-Key') || req.body.idempotencyKey || '').trim();
    const { bookingId } = req.body;
    if (!key || key.length > 100) return res.status(400).json({ message: 'Idempotency-Key header (or idempotencyKey field) is required' });
    if (!mongoose.isValidObjectId(bookingId)) return res.status(400).json({ message: 'Invalid booking' });

    // Replay: same key -> return the original payment without charging again
    const existing = await Payment.findOne({ user: req.user._id, key });
    if (existing) {
      if (String(existing.booking) !== String(bookingId)) return res.status(409).json({ message: 'Idempotency-Key was already used for a different booking' });
      return res.json({ payment: existing, replayed: true });
    }

    const booking = await Booking.findOne({ _id: bookingId, customer: req.user._id });
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (booking.status === 'Cancelled') return res.status(409).json({ message: 'Booking is cancelled' });
    if (booking.paymentStatus !== 'unpaid') return res.status(409).json({ message: 'Booking is already paid' });

    let payment;
    try {
      payment = await Payment.create({ key, user: req.user._id, booking: booking._id, amount: booking.price, receiptNo: `RC-${booking.tracking}` });
    } catch (e) {
      if (e.code === 11000) {
        const ex = await Payment.findOne({ user: req.user._id, key });
        return res.json({ payment: ex, replayed: true });
      }
      throw e;
    }

    // Lock the booking so two different keys cannot both pay it
    const locked = await Booking.findOneAndUpdate({ _id: booking._id, paymentStatus: 'unpaid' }, { paymentStatus: 'paid', payment: payment._id }, { new: true });
    if (!locked) {
      payment.status = 'failed';
      await payment.save();
      return res.status(409).json({ message: 'Booking is already paid' });
    }
    // Atomic debit: only succeeds if balance is sufficient
    const payer = await User.findOneAndUpdate({ _id: req.user._id, walletBalance: { $gte: booking.price } }, { $inc: { walletBalance: -booking.price } }, { new: true });
    if (!payer) {
      await Booking.updateOne({ _id: booking._id }, { paymentStatus: 'unpaid', $unset: { payment: 1 } });
      payment.status = 'failed';
      await payment.save();
      return res.status(402).json({ message: 'Insufficient Sahulat Wallet balance' });
    }
    const earner = await User.findByIdAndUpdate(booking.providerUser, { $inc: { walletBalance: booking.price } }, { new: true });
    await Transaction.create([
      { user: payer._id, type: 'payment', direction: 'debit', amount: booking.price, balanceAfter: payer.walletBalance, booking: booking._id, description: `Payment ${booking.tracking}` },
      { user: earner._id, type: 'earning', direction: 'credit', amount: booking.price, balanceAfter: earner.walletBalance, booking: booking._id, description: `Earning ${booking.tracking}` },
    ]);
    payment.status = 'succeeded';
    await payment.save();
    await notify(booking.providerUser, { title: `Payment received ${booking.tracking}`, body: `Rs ${booking.price} credited (simulated).`, titleUr: `ادائیگی موصول ${booking.tracking}`, bodyUr: `Rs ${booking.price} جمع ہو گئے (فرضی)۔`, type: 'payment', booking: booking._id });
    res.status(201).json({ payment, replayed: false, balance: payer.walletBalance });
  })
);

module.exports = router;
