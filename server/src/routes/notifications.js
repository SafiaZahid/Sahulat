const router = require('express').Router();
const mongoose = require('mongoose');
const { Notification } = require('../models');
const { protect } = require('../middleware/auth');
const wrap = require('../utils/wrap');

router.use(protect);

router.get(
  '/',
  wrap(async (req, res) => {
    const notifications = await Notification.find({ user: req.user._id }).sort('-createdAt').limit(100);
    res.json({ notifications });
  })
);

router.get(
  '/unread-count',
  wrap(async (req, res) => {
    res.json({ count: await Notification.countDocuments({ user: req.user._id, read: false }) });
  })
);

router.patch(
  '/read-all',
  wrap(async (req, res) => {
    await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
    res.json({ ok: true });
  })
);

// Ownership enforced by filtering on user
router.patch(
  '/:id/read',
  wrap(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid id' });
    const n = await Notification.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { read: true }, { new: true });
    if (!n) return res.status(404).json({ message: 'Notification not found' });
    res.json({ notification: n });
  })
);

module.exports = router;
