const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { User, Booking } = require('../models');

// Authentication: verifies the JWT and loads the (active) user
async function protect(req, res, next) {
  try {
    const h = req.headers.authorization || '';
    const token = h.startsWith('Bearer ') ? h.slice(7) : null;
    if (!token) return res.status(401).json({ message: 'Not authenticated' });
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.id);
    if (!user || !user.active) return res.status(401).json({ message: 'Account unavailable' });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: 'Invalid or expired token' });
  }
}

// RBAC: only listed roles may continue
const requireRole =
  (...roles) =>
  (req, res, next) =>
    roles.includes(req.user.role) ? next() : res.status(403).json({ message: 'Forbidden for your role' });

// Resource ownership: caller must be the booking's customer, its provider, or an admin
async function bookingAccess(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid booking id' });
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    const uid = String(req.user._id);
    let actorRole = null;
    if (req.user.role === 'admin') actorRole = 'admin';
    else if (String(booking.customer) === uid) actorRole = 'customer';
    else if (String(booking.providerUser) === uid) actorRole = 'provider';
    if (!actorRole) return res.status(403).json({ message: 'You do not have access to this booking' });
    req.booking = booking;
    req.actorRole = actorRole;
    next();
  } catch (e) {
    next(e);
  }
}

module.exports = { protect, requireRole, bookingAccess };
