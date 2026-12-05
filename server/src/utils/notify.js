const { Notification, User } = require('../models');
const { emitToUser } = require('./socket');

// Persist a notification and push it live to the user's socket room
async function notify(userId, { title, body, titleUr, bodyUr, type = 'info', booking }) {
  const n = await Notification.create({ user: userId, title, body, titleUr, bodyUr, type, booking });
  emitToUser(String(userId), 'notification', n);
  return n;
}

async function notifyAdmins(payload) {
  const admins = await User.find({ role: 'admin', active: true }).select('_id');
  await Promise.all(admins.map((a) => notify(a._id, payload)));
}

module.exports = { notify, notifyAdmins };
