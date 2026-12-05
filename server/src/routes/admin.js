const router = require('express').Router();
const mongoose = require('mongoose');
const { Booking, Provider, User, Payment } = require('../models');
const { protect, requireRole } = require('../middleware/auth');
const { notify } = require('../utils/notify');
const { populateBooking } = require('../utils/slots');
const wrap = require('../utils/wrap');

router.use(protect, requireRole('admin'));

const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function bookingFilter(q) {
  const f = {};
  if (q.status) f.status = String(q.status);
  if (q.category) f.category = String(q.category);
  if (q.area) f.$and = [{ $or: [{ area: new RegExp(esc(q.area), 'i') }, { city: new RegExp(esc(q.area), 'i') }] }];
  if (q.payment) f.paymentStatus = String(q.payment);
  if (q.search) {
    const rx = new RegExp(esc(q.search), 'i');
    const users = await User.find({ name: rx }).select('_id');
    const ids = users.map((u) => u._id);
    f.$or = [{ tracking: rx }, { address: rx }, { customer: { $in: ids } }, { providerUser: { $in: ids } }];
  }
  return f;
}

/* Analytics */
router.get(
  '/stats',
  wrap(async (req, res) => {
    const since = new Date();
    since.setDate(since.getDate() - 13);
    since.setHours(0, 0, 0, 0);
    const [totalBookings, pendingVerifications, activeProviders, totalUsers, rev, byStatus, byCategory, byArea, byCity, bookingTrend, revTrend] = await Promise.all([
      Booking.countDocuments(),
      Provider.countDocuments({ status: 'pending' }),
      Provider.countDocuments({ status: 'approved' }),
      User.countDocuments(),
      Payment.aggregate([{ $match: { status: 'succeeded' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      Booking.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Booking.aggregate([{ $group: { _id: '$category', count: { $sum: 1 }, revenue: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$price', 0] } } } }, { $sort: { count: -1 } }]),
      Booking.aggregate([{ $group: { _id: '$area', count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 8 }]),
      Booking.aggregate([{ $group: { _id: '$city', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      Booking.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } }]),
      Payment.aggregate([{ $match: { status: 'succeeded', createdAt: { $gte: since } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, total: { $sum: '$amount' } } }]),
    ]);
    const bt = Object.fromEntries(bookingTrend.map((d) => [d._id, d.count]));
    const rt = Object.fromEntries(revTrend.map((d) => [d._id, d.total]));
    const trend = [];
    for (let i = 0; i < 14; i++) {
      const d = new Date(since);
      d.setDate(since.getDate() + i);
      const k = d.toISOString().slice(0, 10);
      trend.push({ date: k, bookings: bt[k] || 0, revenue: rt[k] || 0 });
    }
    const map = (arr) => arr.map((x) => ({ name: x._id || 'Unknown', count: x.count, revenue: x.revenue }));
    res.json({
      simulated: true,
      kpis: { totalBookings, pendingVerifications, activeProviders, totalUsers, revenue: rev[0]?.total || 0 },
      byStatus: map(byStatus),
      byCategory: map(byCategory),
      byArea: map(byArea),
      byCity: map(byCity),
      trend,
    });
  })
);

/* Bookings table + CSV */
router.get(
  '/bookings',
  wrap(async (req, res) => {
    const filter = await bookingFilter(req.query);
    res.json({ bookings: await populateBooking(Booking.find(filter).sort('-createdAt').limit(300)) });
  })
);

const csvCell = (v) => {
  let s = v === undefined || v === null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // neutralise spreadsheet formula injection
  return `"${s.replace(/"/g, '""')}"`;
};
router.get(
  '/export/bookings.csv',
  wrap(async (req, res) => {
    const filter = await bookingFilter(req.query);
    const rows = await populateBooking(Booking.find(filter).sort('-createdAt'));
    const head = ['Tracking', 'Created', 'Customer', 'Provider', 'Category', 'City', 'Area', 'Date', 'Slot', 'Status', 'Payment', 'Amount (PKR, simulated)'];
    const lines = [head.map(csvCell).join(',')];
    for (const b of rows) {
      lines.push(
        [b.tracking, b.createdAt.toISOString(), b.customer?.name, b.provider?.user?.name, b.category, b.city, b.area, b.scheduledDate, b.slotStart, b.status, b.paymentStatus, b.price].map(csvCell).join(',')
      );
    }
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="sahulat-bookings.csv"');
    res.send('﻿' + lines.join('\n'));
  })
);

/* Providers & verification */
router.get(
  '/providers',
  wrap(async (req, res) => {
    const f = {};
    if (req.query.status) f.status = String(req.query.status);
    if (req.query.search) {
      const rx = new RegExp(esc(req.query.search), 'i');
      const users = await User.find({ name: rx }).select('_id');
      f.$or = [{ title: rx }, { area: rx }, { user: { $in: users.map((u) => u._id) } }];
    }
    res.json({ providers: await Provider.find(f).populate('user', 'name email phone').sort('-createdAt') });
  })
);

router.patch(
  '/providers/:id',
  wrap(async (req, res) => {
    const { status, note } = req.body;
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid id' });
    if (!['approved', 'rejected', 'pending'].includes(status)) return res.status(400).json({ message: 'Invalid status' });
    const p = await Provider.findById(req.params.id);
    if (!p) return res.status(404).json({ message: 'Provider not found' });
    p.status = status;
    p.reviewNote = typeof note === 'string' ? note.slice(0, 300) : undefined;
    await p.save();
    if (status !== 'pending') {
      const ok = status === 'approved';
      await notify(p.user, {
        title: ok ? 'Application approved' : 'Application rejected',
        body: ok ? 'You are now a Verified provider.' : p.reviewNote || 'Please review your documents and re-apply.',
        titleUr: ok ? 'درخواست منظور' : 'درخواست مسترد',
        bodyUr: ok ? 'آپ اب تصدیق شدہ فراہم کنندہ ہیں۔' : p.reviewNote || 'براہ کرم دستاویزات چیک کر کے دوبارہ درخواست دیں۔',
        type: 'verification',
      });
    }
    res.json({ provider: p });
  })
);

/* Users, payments */
router.get(
  '/users',
  wrap(async (req, res) => {
    const f = {};
    if (req.query.role) f.role = String(req.query.role);
    if (req.query.search) {
      const rx = new RegExp(esc(req.query.search), 'i');
      f.$or = [{ name: rx }, { email: rx }];
    }
    res.json({ users: await User.find(f).sort('-createdAt').limit(300) });
  })
);

router.patch(
  '/users/:id',
  wrap(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid id' });
    const u = await User.findById(req.params.id);
    if (!u) return res.status(404).json({ message: 'User not found' });
    if (u.role === 'admin') return res.status(403).json({ message: 'Admin accounts cannot be changed here' });
    if (typeof req.body.active === 'boolean') u.active = req.body.active;
    await u.save();
    res.json({ user: u });
  })
);

router.get(
  '/payments',
  wrap(async (req, res) => {
    res.json({ payments: await Payment.find().sort('-createdAt').limit(300).populate('user', 'name').populate('booking', 'tracking category') });
  })
);

module.exports = router;
