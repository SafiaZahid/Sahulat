const router = require('express').Router();
const { Booking } = require('../models');
const wrap = require('../utils/wrap');

// Public tracking page data (reached via QR on the receipt). No names, phones, addresses or amounts.
router.get(
  '/track/:tracking',
  wrap(async (req, res) => {
    if (!/^SH-\d{4}-\d{4,}$/.test(req.params.tracking)) return res.status(400).json({ message: 'Invalid tracking number' });
    const b = await Booking.findOne({ tracking: req.params.tracking }).populate({ path: 'provider', select: 'status category' });
    if (!b) return res.status(404).json({ message: 'Tracking number not found' });
    res.json({
      tracking: b.tracking,
      category: b.category,
      city: b.city,
      status: b.status,
      scheduledDate: b.scheduledDate,
      providerVerified: b.provider?.status === 'approved',
      paymentStatus: b.paymentStatus === 'paid' ? 'paid' : 'unpaid',
      history: b.statusHistory.map((h) => ({ status: h.status, at: h.at })),
    });
  })
);

module.exports = router;
