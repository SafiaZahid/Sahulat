
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');
const { UPLOAD_DIR } = require('./middleware/upload');

if (!process.env.JWT_SECRET) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be set in production');
  }
  process.env.JWT_SECRET = 'dev-only-secret-change-me';
}

const app = express();

app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({
  origin: (process.env.CLIENT_URL || 'http://localhost:3000,http://localhost:5173').split(','),
  credentials: true
}));
app.use(express.json({ limit: '1mb' }));

const clean = (o) => {
  if (!o || typeof o !== 'object') return;
  for (const k of Object.keys(o)) {
    if (k.startsWith('$') || k.includes('.')) delete o[k];
    else clean(o[k]);
  }
};

app.use((req, _res, next) => {
  clean(req.body);
  clean(req.query);
  clean(req.params);
  next();
});

app.use('/api/auth', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: true,
  legacyHeaders: false
}));

app.use('/api/public', rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false
}));

app.use('/uploads', express.static(UPLOAD_DIR));

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/services', require('./routes/services'));
app.use('/api/providers', require('./routes/providers'));
app.use('/api/bookings', require('./routes/bookings'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/reviews', require('./routes/reviews'));
app.use('/api/community', require('./routes/community'));
app.use('/api/public', require('./routes/public'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/bazar', require('./routes/bazar'));
app.use('/api', require('./routes/payments'));

app.use((req, res) => res.status(404).json({ message: 'Not found' }));

app.use((err, _req, res, _next) => {
  if (
    err.name === 'ValidationError' ||
    err.name === 'CastError' ||
    err.name === 'MulterError' ||
    /Only PNG/.test(err.message)
  ) {
    return res.status(400).json({ message: err.message });
  }

  if (err.message === 'statusHistory is append-only') {
    return res.status(409).json({ message: err.message });
  }

  console.error(err);
  res.status(500).json({ message: 'Server error' });
});

// Local development only
if (require.main === module) {
  const http = require('http');
  const socket = require('./utils/socket');
  const server = http.createServer(app);

  socket.init(server);

  connectDB()
    .then(() => {
      const PORT = process.env.PORT || 5000;
      server.listen(PORT, () => console.log(`Sahulat API listening on :${PORT}`));
    })
    .catch((err) => {
      console.error('Failed to start:', err.message);
      process.exit(1);
    });
}

module.exports = app;
