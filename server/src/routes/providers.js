const router = require('express').Router();
const mongoose = require('mongoose');
const { Provider, Service, Booking, Review, Transaction } = require('../models');
const { protect, requireRole } = require('../middleware/auth');
const { upload, saveFiles } = require('../middleware/upload');
const { notifyAdmins } = require('../utils/notify');
const { freeSlots, todayPK } = require('../utils/slots');
const wrap = require('../utils/wrap');

const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

// Public-facing shape (approved providers only)
const card = (p) => ({
  _id: p._id,
  name: p.user?.name,
  avatarUrl: p.user?.avatarUrl,
  category: p.category,
  title: p.title,
  description: p.description,
  area: p.area,
  city: p.city,
  price: p.price,
  experience: p.experience,
  rating: p.rating,
  ratingCount: p.ratingCount,
  online: p.online,
  verified: p.status === 'approved',
});

router.use(protect);

/* ----- Provider self-service (declared before /:id) ----- */
router.get(
  '/me',
  requireRole('provider'),
  wrap(async (req, res) => {
    const p = await Provider.findOne({ user: req.user._id });
    res.json({ provider: p });
  })
);

router.get(
  '/me/stats',
  requireRole('provider'),
  wrap(async (req, res) => {
    const [completed, active, requested, earn] = await Promise.all([
      Booking.countDocuments({ providerUser: req.user._id, status: 'Completed' }),
      Booking.countDocuments({ providerUser: req.user._id, status: { $in: ['Accepted', 'On the way', 'In Progress'] } }),
      Booking.countDocuments({ providerUser: req.user._id, status: 'Requested' }),
      Transaction.aggregate([
        { $match: { user: req.user._id, type: 'earning' } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
    ]);
    res.json({ completed, active, requested, earnings: earn[0]?.total || 0 });
  })
);

router.post(
  '/apply',
  requireRole('provider'),
  upload.array('documents', 5),
  wrap(async (req, res) => {
    const { category, title, description, area, city, price, experience } = req.body;
    if (!category || !title || !price) return res.status(400).json({ message: 'Category, title and price are required' });
    if (!(await Service.exists({ slug: String(category), active: true }))) return res.status(400).json({ message: 'Unknown service category' });
    const docs = await saveFiles(req.files);
    let p = await Provider.findOne({ user: req.user._id });
    if (p && p.status === 'approved') return res.status(409).json({ message: 'Already approved' });
    const data = {
      category: String(category),
      title: String(title),
      description: description ? String(description) : undefined,
      area: area ? String(area) : req.user.area,
      city: city ? String(city) : req.user.city,
      price: Math.max(0, Number(price) || 0),
      experience: Math.max(0, Number(experience) || 0),
      status: 'pending',
      reviewNote: undefined,
    };
    if (p) {
      Object.assign(p, data);
      p.documents.push(...docs);
    } else {
      p = new Provider({ ...data, user: req.user._id, documents: docs });
    }
    await p.save();
    await notifyAdmins({
      title: 'New provider application',
      body: `${req.user.name} applied as ${p.title}`,
      titleUr: 'نئی فراہم کنندہ درخواست',
      bodyUr: `${req.user.name} نے بطور ${p.title} درخواست دی`,
      type: 'verification',
    });
    res.status(201).json({ provider: p });
  })
);

router.post(
  '/me/documents',
  requireRole('provider'),
  upload.array('documents', 5),
  wrap(async (req, res) => {
    const p = await Provider.findOne({ user: req.user._id });
    if (!p) return res.status(404).json({ message: 'Submit your application first' });
    if (!req.files?.length) return res.status(400).json({ message: 'No files uploaded' });
    p.documents.push(...(await saveFiles(req.files)));
    await p.save();
    res.json({ provider: p });
  })
);

router.patch(
  '/me',
  requireRole('provider'),
  wrap(async (req, res) => {
    const p = await Provider.findOne({ user: req.user._id });
    if (!p) return res.status(404).json({ message: 'No provider profile' });
    if (typeof req.body.online === 'boolean') p.online = req.body.online;
    if (req.body.price !== undefined) p.price = Math.max(0, Number(req.body.price) || 0);
    if (typeof req.body.description === 'string') p.description = req.body.description.slice(0, 1000);
    await p.save();
    res.json({ provider: p });
  })
);

// Replace availability; slots that already have an active booking cannot be removed
router.put(
  '/me/availability',
  requireRole('provider'),
  wrap(async (req, res) => {
    const p = await Provider.findOne({ user: req.user._id });
    if (!p) return res.status(404).json({ message: 'No provider profile' });
    const slots = Array.isArray(req.body.slots) ? req.body.slots : [];
    const seen = new Set();
    const clean = [];
    for (const s of slots) {
      if (!DATE.test(s?.date) || !TIME.test(s?.start) || !TIME.test(s?.end)) return res.status(400).json({ message: 'Invalid slot format' });
      if (s.end <= s.start) return res.status(400).json({ message: `Slot ${s.date} ${s.start}: end must be after start` });
      const k = `${s.date}|${s.start}`;
      if (seen.has(k)) return res.status(409).json({ message: `Duplicate slot ${s.date} ${s.start}` });
      seen.add(k);
      clean.push({ date: s.date, start: s.start, end: s.end });
    }
    const active = await Booking.find({ provider: p._id, status: { $ne: 'Cancelled' }, scheduledDate: { $gte: todayPK() } }).select('scheduledDate slotStart');
    const missing = active.find((b) => !seen.has(`${b.scheduledDate}|${b.slotStart}`));
    if (missing) return res.status(409).json({ message: `Slot ${missing.scheduledDate} ${missing.slotStart} has a booking and cannot be removed` });
    p.availability = clean;
    await p.save();
    res.json({ provider: p });
  })
);

/* ----- Browse (approved providers) ----- */
router.get(
  '/',
  wrap(async (req, res) => {
    const { category, area, search, sort } = req.query;
    const filter = { status: 'approved' };
    if (category) filter.category = String(category);
    if (area) filter.area = new RegExp(esc(area), 'i');
    if (search) {
      const rx = new RegExp(esc(search), 'i');
      filter.$or = [{ title: rx }, { description: rx }, { area: rx }, { category: rx }];
    }
    const sortBy = sort === 'price' ? { price: 1 } : { rating: -1, ratingCount: -1 };
    let list = await Provider.find(filter).populate('user', 'name avatarUrl').sort(sortBy).limit(60);
    const requestedArea = String(area || req.user.area || '').toLowerCase();
    const score = (p) => (requestedArea && String(p.area || '').toLowerCase().includes(requestedArea) ? 35 : 0) + (p.online ? 20 : 0) + Math.min(5, Number(p.rating || 0)) * 7 + Math.min(5, Number(p.experience || 0)) * 2;
    const reason = (p) => [requestedArea && String(p.area || '').toLowerCase().includes(requestedArea) ? 'Matches your area' : null, p.online ? 'Available online' : null, p.rating >= 4.5 ? 'Highly rated' : null, p.experience >= 3 ? 'Experienced provider' : null].filter(Boolean).join(' · ');
    if (sort === 'smart') list = list.sort((a, b) => score(b) - score(a));
    res.json({ providers: list.map((p) => ({ ...card(p), ...(sort === 'smart' ? { matchScore: Math.round(score(p)), matchReason: reason(p) } : {}) })) });
  })
);

router.get(
  '/:id',
  wrap(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid id' });
    const p = await Provider.findOne({ _id: req.params.id, status: 'approved' }).populate('user', 'name avatarUrl');
    if (!p) return res.status(404).json({ message: 'Provider not found' });
    const reviews = await Review.find({ provider: p._id }).sort('-createdAt').limit(10).populate('customer', 'name');
    res.json({
      provider: card(p),
      freeSlots: await freeSlots(p),
      reviews: reviews.map((r) => ({ _id: r._id, rating: r.rating, comment: r.comment, name: r.customer?.name, createdAt: r.createdAt })),
    });
  })
);

module.exports = router;
