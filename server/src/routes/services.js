const router = require('express').Router();
const mongoose = require('mongoose');
const { Service } = require('../models');
const { protect, requireRole } = require('../middleware/auth');
const wrap = require('../utils/wrap');

router.get(
  '/',
  wrap(async (req, res) => {
    const filter = req.query.all === '1' ? {} : { active: true };
    res.json({ services: await Service.find(filter).sort('name') });
  })
);

router.post(
  '/',
  protect,
  requireRole('admin'),
  wrap(async (req, res) => {
    const { slug, name, nameUr, icon, basePrice, description } = req.body;
    if (typeof slug !== 'string' || typeof name !== 'string') return res.status(400).json({ message: 'slug and name are required' });
    if (await Service.exists({ slug: slug.toLowerCase() })) return res.status(409).json({ message: 'Slug already exists' });
    const s = await Service.create({ slug, name, nameUr, icon, basePrice: Number(basePrice) || 0, description });
    res.status(201).json({ service: s });
  })
);

router.patch(
  '/:id',
  protect,
  requireRole('admin'),
  wrap(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid id' });
    const s = await Service.findById(req.params.id);
    if (!s) return res.status(404).json({ message: 'Service not found' });
    for (const k of ['name', 'nameUr', 'description', 'icon']) if (typeof req.body[k] === 'string') s[k] = req.body[k];
    if (req.body.basePrice !== undefined) s.basePrice = Number(req.body.basePrice) || 0;
    if (typeof req.body.active === 'boolean') s.active = req.body.active;
    await s.save();
    res.json({ service: s });
  })
);

module.exports = router;
