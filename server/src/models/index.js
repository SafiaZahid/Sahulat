const mongoose = require('mongoose');
const { Schema } = mongoose;

const STATUSES = ['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed', 'Cancelled'];

/* ---------- User ---------- */
const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ['customer', 'provider', 'admin'], default: 'customer' },
    phone: { type: String, trim: true },
    avatarUrl: { type: String, trim: true },
    city: { type: String, default: 'Karachi', trim: true },
    area: { type: String, trim: true },
    walletBalance: { type: Number, default: 0, min: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);
userSchema.set('toJSON', {
  transform: (_d, ret) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

/* ---------- Service (category catalogue) ---------- */
const serviceSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true },
    nameUr: String,
    icon: String,
    basePrice: { type: Number, default: 0 },
    description: String,
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

/* ---------- Provider profile ---------- */
const providerSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    category: { type: String, required: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 1000 },
    area: { type: String, trim: true },
    city: { type: String, trim: true, default: 'Karachi' },
    price: { type: Number, required: true, min: 0 },
    experience: { type: Number, default: 0 },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    reviewNote: String,
    documents: [{ url: String, name: String, uploadedAt: { type: Date, default: Date.now }, _id: false }],
    availability: [{ date: String, start: String, end: String, _id: false }],
    online: { type: Boolean, default: true },
    rating: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true, toJSON: { virtuals: true } }
);
providerSchema.virtual('verified').get(function () {
  return this.status === 'approved';
});

/* ---------- Booking ---------- */
const bookingSchema = new Schema(
  {
    tracking: { type: String, unique: true, required: true },
    customer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    provider: { type: Schema.Types.ObjectId, ref: 'Provider', required: true },
    providerUser: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    category: { type: String, required: true },
    area: String,
    city: String,
    address: { type: String, trim: true, maxlength: 300 },
    notes: { type: String, trim: true, maxlength: 500 },
    scheduledDate: { type: String, required: true }, // YYYY-MM-DD (Asia/Karachi)
    slotStart: { type: String, required: true },
    slotEnd: String,
    price: { type: Number, required: true, min: 0 },
    status: { type: String, enum: STATUSES, default: 'Requested' },
    statusHistory: [
      {
        status: { type: String, enum: STATUSES },
        at: { type: Date, default: Date.now },
        by: { type: Schema.Types.ObjectId, ref: 'User' },
        byRole: String,
        note: String,
        _id: false,
      },
    ],
    paymentStatus: { type: String, enum: ['unpaid', 'paid', 'refunded'], default: 'unpaid' },
    payment: { type: Schema.Types.ObjectId, ref: 'Payment' },
    reviewed: { type: Boolean, default: false },
    // Unique + sparse: guarantees one active booking per provider slot (removed on cancel)
    slotKey: { type: String },
  },
  { timestamps: true }
);
bookingSchema.index({ slotKey: 1 }, { unique: true, sparse: true });
bookingSchema.index({ customer: 1, createdAt: -1 });
bookingSchema.index({ providerUser: 1, createdAt: -1 });

// statusHistory is append-only: snapshot on load, reject any save that alters earlier entries
const snap = (h) => `${h.status}|${new Date(h.at).getTime()}|${h.by || ''}|${h.note || ''}`;
bookingSchema.post('init', function () {
  if (!Array.isArray(this.statusHistory)) this.statusHistory = [];
  this.$locals.hist = this.statusHistory.map(snap);
});
bookingSchema.pre('save', function (next) {
  if (this.isNew || !this.isModified('statusHistory')) return next();
  const prev = this.$locals.hist || [];
  const cur = (this.statusHistory || []).map(snap);
  for (let i = 0; i < prev.length; i++) {
    if (cur[i] !== prev[i]) return next(new Error('statusHistory is append-only'));
  }
  next();
});

/* ---------- Notification ---------- */
const notificationSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: String,
    body: String,
    titleUr: String,
    bodyUr: String,
    type: { type: String, default: 'info' },
    booking: { type: Schema.Types.ObjectId, ref: 'Booking' },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

/* ---------- Wallet transaction & Payment ---------- */
const transactionSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['topup', 'payment', 'earning', 'refund', 'refund-debit'], required: true },
    direction: { type: String, enum: ['credit', 'debit'], required: true },
    amount: { type: Number, required: true, min: 0 },
    balanceAfter: Number,
    booking: { type: Schema.Types.ObjectId, ref: 'Booking' },
    order: { type: Schema.Types.ObjectId, ref: 'Order' },
    description: String,
  },
  { timestamps: true }
);

/* ---------- Sahulat Bazar order ---------- */
const orderItemSchema = new Schema(
  {
    productId: { type: String, required: true },
    name: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const orderSchema = new Schema(
  {
    orderNo: { type: String, required: true, unique: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    idempotencyKey: { type: String, required: true },
    items: { type: [orderItemSchema], required: true },
    total: { type: Number, required: true, min: 1 },
    paymentMethod: { type: String, enum: ['cod', 'wallet'], required: true },
    paymentStatus: { type: String, enum: ['unpaid', 'paid'], required: true },
    status: { type: String, enum: ['placed', 'processing', 'completed', 'cancelled'], default: 'placed' },
    delivery: {
      name: { type: String, required: true, trim: true, maxlength: 80 },
      phone: { type: String, required: true, trim: true, maxlength: 30 },
      city: { type: String, required: true, trim: true, maxlength: 100 },
      area: { type: String, required: true, trim: true, maxlength: 100 },
      address: { type: String, required: true, trim: true, maxlength: 300 },
      notes: { type: String, trim: true, maxlength: 500, default: '' },
    },
  },
  { timestamps: true }
);
orderSchema.index({ user: 1, idempotencyKey: 1 }, { unique: true });

const paymentSchema = new Schema(
  {
    key: { type: String, required: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    booking: { type: Schema.Types.ObjectId, ref: 'Booking', required: true },
    amount: { type: Number, required: true },
    status: { type: String, enum: ['processing', 'succeeded', 'failed', 'refunded'], default: 'processing' },
    receiptNo: String,
    method: { type: String, default: 'Sahulat Wallet (simulated)' },
  },
  { timestamps: true }
);
paymentSchema.index({ user: 1, key: 1 }, { unique: true });

/* ---------- Review ---------- */
const reviewSchema = new Schema(
  {
    booking: { type: Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true },
    customer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    provider: { type: Schema.Types.ObjectId, ref: 'Provider', required: true },
    rating: { type: Number, min: 1, max: 5, required: true },
    comment: { type: String, maxlength: 500, trim: true },
  },
  { timestamps: true }
);

/* ---------- CommunityCare requests ---------- */
const communityRequestSchema = new Schema({
  customer: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  kind: { type: String, enum: ['ElderCare', 'HealthAccess', 'LearnTogether', 'CommunityHelp'], required: true },
  area: { type: String, required: true, maxlength: 120 },
  details: { type: String, required: true, maxlength: 800 },
  status: { type: String, enum: ['Submitted', 'Under review', 'Matched', 'Resolved', 'Unable to assist'], default: 'Submitted' },
  adminNote: { type: String, maxlength: 500 },
}, { timestamps: true });

/* ---------- Counter (tracking numbers) ---------- */
const counterSchema = new Schema({ _id: String, seq: { type: Number, default: 0 } });

module.exports = {
  STATUSES,
  User: mongoose.model('User', userSchema),
  Service: mongoose.model('Service', serviceSchema),
  Provider: mongoose.model('Provider', providerSchema),
  Booking: mongoose.model('Booking', bookingSchema),
  Notification: mongoose.model('Notification', notificationSchema),
  Transaction: mongoose.model('Transaction', transactionSchema),
  Order: mongoose.model('Order', orderSchema),
  Payment: mongoose.model('Payment', paymentSchema),
  Review: mongoose.model('Review', reviewSchema),
  CommunityRequest: mongoose.model('CommunityRequest', communityRequestSchema),
  Counter: mongoose.model('Counter', counterSchema),
};
