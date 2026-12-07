const router = require('express').Router();
const mongoose = require('mongoose');
const { Booking, Review, Provider } = require('../models');
const { protect, requireRole } = require('../middleware/auth');
const { notify } = require('../utils/notify');
const wrap = require('../utils/wrap');

router.get(
  '/public',
  wrap(async (_req, res) => {
    const reviews = await Review.find({})
      .sort({ createdAt: -1 })
      .limit(24)
      .populate({ path: 'provider', select: 'category title rating ratingCount' })
      .lean();
    res.json({
      reviews: reviews.map((r) => ({
        id: String(r._id),
        rating: r.rating,
        comment: r.comment || '',
        category: r.provider?.category || 'Sahulat service',
        providerCategory: r.provider?.category || '',
        providerTitle: r.provider?.title || '',
        providerRating: r.provider?.rating || 0,
        providerRatingCount: r.provider?.ratingCount || 0,
        createdAt: r.createdAt,
      })),
    });
  })
);

router.post(
  '/',
  protect,
  requireRole('customer'),
  wrap(async (req, res) => {
    const { bookingId, comment } = req.body;
    const rating = Number(req.body.rating);
    if (!mongoose.isValidObjectId(bookingId)) return res.status(400).json({ message: 'Invalid booking' });
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) return res.status(400).json({ message: 'Rating must be 1 to 5' });
    const b = await Booking.findOne({ _id: bookingId, customer: req.user._id });
    if (!b) return res.status(404).json({ message: 'Booking not found' });
    if (b.status !== 'Completed') return res.status(409).json({ message: 'You can review only completed bookings' });
    if (b.reviewed) return res.status(409).json({ message: 'Already reviewed' });
    const review = await Review.create({ booking: b._id, customer: req.user._id, provider: b.provider, rating, comment: typeof comment === 'string' ? comment : undefined });
    const agg = await Review.aggregate([{ $match: { provider: b.provider } }, { $group: { _id: null, avg: { $avg: '$rating' }, n: { $sum: 1 } } }]);
    await Provider.updateOne({ _id: b.provider }, { rating: Math.round(agg[0].avg * 10) / 10, ratingCount: agg[0].n });
    b.reviewed = true;
    await b.save();
    await notify(b.providerUser, { title: `New ${rating}★ review`, body: `Booking ${b.tracking}`, titleUr: `نیا ${rating}★ ریویو`, bodyUr: `بکنگ ${b.tracking}`, type: 'review', booking: b._id });
    res.status(201).json({ review });
  })
);

module.exports = router;
