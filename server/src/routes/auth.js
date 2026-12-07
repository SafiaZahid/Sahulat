const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { User } = require('../models');
const { protect } = require('../middleware/auth');
const { upload, saveFiles } = require('../middleware/upload');
const wrap = require('../utils/wrap');

const sign = (u) => jwt.sign({ id: u._id, role: u.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
const safeEq = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
const isStr = (v) => typeof v === 'string' && v.trim().length > 0;

router.post(
  '/register',
  wrap(async (req, res) => {
    const { name, email, password, role = 'customer', phone, city, area, adminInviteCode } = req.body;
    if (![name, email, password].every(isStr)) return res.status(400).json({ message: 'Name, email and password are required' });
    if (password.length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters' });
    if (!['customer', 'provider', 'admin'].includes(role)) return res.status(400).json({ message: 'Invalid role' });
    if (role === 'admin') {
      const code = process.env.ADMIN_INVITE_CODE;
      if (!code || !isStr(adminInviteCode) || !safeEq(adminInviteCode, code)) {
        return res.status(403).json({ message: 'Invalid admin invite code' });
      }
    }
    const lower = email.toLowerCase().trim();
    if (await User.exists({ email: lower })) return res.status(409).json({ message: 'Email already registered' });
    const user = await User.create({
      name,
      email: lower,
      password: await bcrypt.hash(password, 10),
      role,
      phone: isStr(phone) ? phone : undefined,
      city: isStr(city) ? city : undefined,
      area: isStr(area) ? area : undefined,
      walletBalance: role === 'customer' ? 1000 : 0, // simulated welcome credit
    });
    res.status(201).json({ token: sign(user), user });
  })
);

router.post(
  '/login',
  wrap(async (req, res) => {
    const { email, password } = req.body;
    if (!isStr(email) || !isStr(password)) return res.status(400).json({ message: 'Email and password are required' });
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user || !(await bcrypt.compare(password, user.password))) return res.status(401).json({ message: 'Invalid email or password' });
    if (!user.active) return res.status(403).json({ message: 'Account is deactivated' });
    res.json({ token: sign(user), user });
  })
);

router.get('/me', protect, (req, res) => res.json({ user: req.user }));

router.patch(
  '/me',
  protect,
  wrap(async (req, res) => {
    for (const k of ['name', 'phone', 'city', 'area']) if (isStr(req.body[k])) req.user[k] = req.body[k].trim();
    await req.user.save();
    res.json({ user: req.user });
  })
);

router.post(
  '/me/avatar',
  protect,
  upload.single('avatar'),
  wrap(async (req, res) => {
    if (!req.file) return res.status(400).json({ message: 'Choose a profile photo to upload' });
    if (!req.file.mimetype.startsWith('image/')) return res.status(400).json({ message: 'Profile photos must be an image' });
    const [photo] = await saveFiles([req.file]);
    req.user.avatarUrl = photo.url;
    await req.user.save();
    res.json({ user: req.user });
  })
);

module.exports = router;
