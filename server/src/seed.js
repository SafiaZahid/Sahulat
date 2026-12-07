require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const { User, Service, Provider, Booking, Notification, Transaction, Payment, Order, Review, Counter } = require('./models');

const PASSWORD = 'Demo@1234';
const FLOW = ['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed'];

const ymd = (offset) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' });
};
const daysAgo = (n, h = 10) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(h, 0, 0, 0);
  return d;
};

const SERVICES = [
  { slug: 'plumber', name: 'Plumber', nameUr: 'پلمبر', basePrice: 1500, description: 'Leaks, fittings, geyser and drainage' },
  { slug: 'electrician', name: 'Electrician', nameUr: 'الیکٹریشن', basePrice: 1200, description: 'Wiring, fans, switches, UPS' },
  { slug: 'doctor', name: 'Doctor', nameUr: 'ڈاکٹر', basePrice: 2500, description: 'Clinic and home-visit appointments' },
  { slug: 'tutor', name: 'Tutor', nameUr: 'ٹیوٹر', basePrice: 1800, description: 'Matric, O/A Levels, Quran and languages' },
  { slug: 'bills', name: 'Bills', nameUr: 'بلز', basePrice: 300, description: 'Utility and service bill payment assistance' },
  { slug: 'ac-repair', name: 'AC Repair', nameUr: 'اے سی مرمت', basePrice: 2000, description: 'Service, gas refill and installation' },
  { slug: 'cleaner', name: 'Cleaner', nameUr: 'صفائی', basePrice: 2200, description: 'Home and sofa deep cleaning' },
  { slug: 'mechanic', name: 'Mechanic', nameUr: 'مکینک', basePrice: 1800, description: 'Car and bike doorstep repair' },
];

const CUSTOMERS = [
  { name: 'Ayesha Khan', email: 'customer@sahulat.pk', phone: '0300-1234567', city: 'Karachi', area: 'Gulshan-e-Iqbal', wallet: 15000 },
  { name: 'Bilal Ahmed', email: 'bilal@sahulat.pk', phone: '0321-7654321', city: 'Lahore', area: 'Johar Town', wallet: 9000 },
  { name: 'Sana Malik', email: 'sana@sahulat.pk', phone: '0333-9876543', city: 'Islamabad', area: 'F-10', wallet: 7000 },
  { name: 'Hamza Raza', email: 'hamza@sahulat.pk', phone: '0345-1122334', city: 'Karachi', area: 'DHA Phase 6', wallet: 12000 },
];

const PROVIDERS = [
  { name: 'Usman Tariq', email: 'provider@sahulat.pk', category: 'plumber', title: 'Expert Plumber & Geyser Technician', city: 'Karachi', area: 'Gulshan-e-Iqbal', price: 1800, exp: 9, status: 'approved' },
  { name: 'Imran Qureshi', email: 'imran@sahulat.pk', category: 'electrician', title: 'Certified Electrician', city: 'Karachi', area: 'DHA Phase 6', price: 1500, exp: 7, status: 'approved' },
  { name: 'Dr. Farah Siddiqui', email: 'farah@sahulat.pk', category: 'doctor', title: 'General Physician (MBBS, FCPS)', city: 'Lahore', area: 'Gulberg', price: 3000, exp: 12, status: 'approved' },
  { name: 'Hassan Ali', email: 'hassan@sahulat.pk', category: 'tutor', title: 'Maths & Physics Tutor (O/A Levels)', city: 'Islamabad', area: 'F-10', price: 2000, exp: 6, status: 'approved' },
  { name: 'Zainab Bukhari', email: 'zainab@sahulat.pk', category: 'tutor', title: 'English & Urdu Tutor', city: 'Lahore', area: 'DHA Phase 5', price: 1700, exp: 5, status: 'approved' },
  { name: 'Kamran Ansari', email: 'kamran@sahulat.pk', category: 'ac-repair', title: 'AC Service & Gas Refill Specialist', city: 'Karachi', area: 'Clifton', price: 2400, exp: 8, status: 'approved' },
  { name: 'Noor Fatima', email: 'noor@sahulat.pk', category: 'cleaner', title: 'Home Deep Cleaning Pro', city: 'Karachi', area: 'North Nazimabad', price: 2600, exp: 4, status: 'approved' },
  { name: 'Shahid Mehmood', email: 'shahid@sahulat.pk', category: 'bills', title: 'Utility Bill Payment Agent', city: 'Rawalpindi', area: 'Saddar', price: 300, exp: 3, status: 'approved' },
  { name: 'Dr. Ali Raza', email: 'aliraza@sahulat.pk', category: 'doctor', title: 'Pediatrician', city: 'Karachi', area: 'Defence', price: 3500, exp: 10, status: 'approved' },
  { name: 'Tariq Jameel', email: 'tariq@sahulat.pk', category: 'electrician', title: 'Electrician (UPS & Solar)', city: 'Lahore', area: 'Model Town', price: 1600, exp: 5, status: 'pending' },
];

async function main() {
  await connectDB();
  await Promise.all([User, Service, Provider, Booking, Notification, Transaction, Payment, Order, Review, Counter].map((m) => m.deleteMany({})));
  await Booking.syncIndexes();
  await Payment.syncIndexes();
  await Order.syncIndexes();
  const hash = await bcrypt.hash(PASSWORD, 10);

  await Service.insertMany(SERVICES);

  // Placeholder documents so the admin "view document" links work out of the box
  const fs = require('fs');
  const { UPLOAD_DIR } = require('./middleware/upload');
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const tinyPdf = '%PDF-1.1\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 150]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n';
  for (const f of ['sample-cnic.pdf', 'sample-certificate.pdf']) fs.writeFileSync(require('path').join(UPLOAD_DIR, f), tinyPdf);

  const admin = await User.create({ name: 'Sahulat Admin', email: 'admin@sahulat.pk', password: hash, role: 'admin', city: 'Karachi' });
  const customers = [];
  for (const c of CUSTOMERS) {
    customers.push(await User.create({ name: c.name, email: c.email, password: hash, role: 'customer', phone: c.phone, city: c.city, area: c.area, walletBalance: c.wallet }));
  }
  const providers = [];
  for (const p of PROVIDERS) {
    const user = await User.create({ name: p.name, email: p.email, password: hash, role: 'provider', city: p.city, area: p.area, phone: '03' + Math.floor(100000000 + Math.random() * 899999999) });
    const availability = [];
    for (let d = 0; d <= 7; d++) {
      for (const [s, e] of [['10:00', '11:00'], ['12:00', '13:00'], ['15:00', '16:00'], ['17:00', '18:00']]) availability.push({ date: ymd(d), start: s, end: e });
    }
    const prov = await Provider.create({
      user: user._id, category: p.category, title: p.title, area: p.area, city: p.city, price: p.price, experience: p.exp, status: p.status, availability,
      description: `${p.exp}+ years of trusted service in ${p.area}, ${p.city}. Punctual, transparent pricing, verified documents.`,
      documents: [{ url: '/uploads/sample-cnic.pdf', name: 'CNIC (sample)' }, { url: '/uploads/sample-certificate.pdf', name: 'Trade certificate (sample)' }],
    });
    providers.push({ user, prov });
  }
  const approved = providers.filter((p) => p.prov.status === 'approved');
  const demoProv = providers[0];
  const demoCust = customers[0];

  // ---- Bookings ----
  let counter = 0;
  const usedKey = new Set();
  const slotsToday = [['10:00', '11:00'], ['12:00', '13:00'], ['15:00', '16:00'], ['17:00', '18:00']];
  const reviewTexts = ['Very professional and on time. Highly recommended!', 'Kaam bohat acha tha, thank you.', 'Fair price and clean work.', 'Good service but arrived a little late.', 'Bohat shandar service, will book again.'];
  let rIdx = 0;

  async function mk({ cust, pr, status, age, offset, slotIdx, paid, review }) {
    counter++;
    const date = ymd(offset);
    const [start, end] = slotsToday[slotIdx % 4];
    const keyBase = `${pr.prov._id}|${date}|${start}`;
    const active = status !== 'Cancelled';
    if (active && usedKey.has(keyBase)) return null;
    if (active) usedKey.add(keyBase);
    const year = new Date().getFullYear();
    const tracking = `SH-${year}-${String(counter).padStart(4, '0')}`;
    const stepCount = status === 'Cancelled' ? 1 : FLOW.indexOf(status) + 1;
    const created = daysAgo(age, 9 + (counter % 6));
    const history = [];
    for (let i = 0; i < stepCount; i++) {
      history.push({ status: FLOW[i], at: new Date(created.getTime() + i * 40 * 60000), by: i === 0 ? cust._id : pr.user._id, byRole: i === 0 ? 'customer' : 'provider' });
    }
    if (status === 'Cancelled') history.push({ status: 'Cancelled', at: new Date(created.getTime() + 30 * 60000), by: cust._id, byRole: 'customer', note: 'Plans changed' });
    const b = await Booking.create({
      tracking, customer: cust._id, provider: pr.prov._id, providerUser: pr.user._id, category: pr.prov.category,
      area: cust.area, city: cust.city, address: `House ${10 + counter}, Street ${1 + (counter % 9)}, ${cust.area}`,
      notes: counter % 3 === 0 ? 'Please call before arriving.' : undefined,
      scheduledDate: date, slotStart: start, slotEnd: end, price: pr.prov.price, status, statusHistory: history,
      slotKey: active ? keyBase : undefined, createdAt: created, updatedAt: history[history.length - 1].at,
    });
    if (paid) {
      const pay = await Payment.create({ key: `seed-${tracking}`, user: cust._id, booking: b._id, amount: b.price, status: 'succeeded', receiptNo: `RC-${tracking}`, createdAt: new Date(created.getTime() + 20 * 60000) });
      await Transaction.create({ user: cust._id, type: 'payment', direction: 'debit', amount: b.price, booking: b._id, description: `Payment ${tracking}`, createdAt: pay.createdAt });
      await Transaction.create({ user: pr.user._id, type: 'earning', direction: 'credit', amount: b.price, booking: b._id, description: `Earning ${tracking}`, createdAt: pay.createdAt });
      await User.updateOne({ _id: cust._id }, { $inc: { walletBalance: -b.price } });
      await User.updateOne({ _id: pr.user._id }, { $inc: { walletBalance: b.price } });
      b.paymentStatus = 'paid';
      b.payment = pay._id;
    }
    if (review) {
      await Review.create({ booking: b._id, customer: cust._id, provider: pr.prov._id, rating: [5, 5, 4, 5, 4][rIdx % 5], comment: reviewTexts[rIdx % 5] });
      rIdx++;
      b.reviewed = true;
    }
    await b.save();
    return b;
  }

  // Past completed bookings spread over 14 days
  let n = 0;
  for (let age = 13; age >= 1; age--) {
    const per = 1 + (age % 3);
    for (let k = 0; k < per; k++) {
      const pr = approved[(n + k) % approved.length];
      const cust = customers[(n + k) % customers.length];
      const done = (n + k) % 5 !== 4;
      await mk({ cust, pr, status: done ? 'Completed' : 'Cancelled', age, offset: -age, slotIdx: k, paid: done, review: done && (n + k) % 2 === 0 });
      n++;
    }
  }
  // Demo provider + demo customer: bookings across every status
  await mk({ cust: demoCust, pr: demoProv, status: 'Completed', age: 5, offset: -5, slotIdx: 3, paid: true, review: false }); // awaiting review
  await mk({ cust: demoCust, pr: demoProv, status: 'In Progress', age: 0, offset: 0, slotIdx: 1, paid: true });
  await mk({ cust: customers[3], pr: demoProv, status: 'On the way', age: 0, offset: 0, slotIdx: 2, paid: false });
  await mk({ cust: customers[1], pr: demoProv, status: 'Accepted', age: 1, offset: 1, slotIdx: 0, paid: false });
  await mk({ cust: customers[2], pr: demoProv, status: 'Requested', age: 0, offset: 1, slotIdx: 2, paid: false });
  await mk({ cust: demoCust, pr: demoProv, status: 'Requested', age: 0, offset: 2, slotIdx: 1, paid: false });
  // Other active bookings for demo customer
  await mk({ cust: demoCust, pr: providers[1], status: 'Accepted', age: 0, offset: 1, slotIdx: 1, paid: false });
  await mk({ cust: demoCust, pr: providers[5], status: 'Requested', age: 0, offset: 3, slotIdx: 0, paid: false });
  await mk({ cust: demoCust, pr: providers[6], status: 'Cancelled', age: 2, offset: -2, slotIdx: 0, paid: false });
  // Other customers
  await mk({ cust: customers[1], pr: providers[2], status: 'Requested', age: 0, offset: 2, slotIdx: 2, paid: false });
  await mk({ cust: customers[2], pr: providers[3], status: 'In Progress', age: 0, offset: 0, slotIdx: 0, paid: true });

  await Counter.create({ _id: `booking-${new Date().getFullYear()}`, seq: counter });

  // Provider ratings from reviews
  const agg = await Review.aggregate([{ $group: { _id: '$provider', avg: { $avg: '$rating' }, n: { $sum: 1 } } }]);
  for (const a of agg) await Provider.updateOne({ _id: a._id }, { rating: Math.round(a.avg * 10) / 10, ratingCount: a.n });

  for (const customer of customers) {
    const fresh = await User.findById(customer._id);
    if (fresh.walletBalance < 5000) {
      const amount = 5000 - fresh.walletBalance;
      const credited = await User.findByIdAndUpdate(customer._id, { $inc: { walletBalance: amount } }, { new: true });
      await Transaction.create({
        user: customer._id,
        type: 'topup',
        direction: 'credit',
        amount,
        balanceAfter: credited.walletBalance,
        description: 'Simulated demo wallet credit',
      });
    }
  }

  // Top-up history for demo customer, balances reflected
  await Transaction.create({ user: demoCust._id, type: 'topup', direction: 'credit', amount: 20000, description: 'Simulated wallet top-up', createdAt: daysAgo(14) });
  for (const u of [demoCust, ...customers.slice(1)]) {
    const fresh = await User.findById(u._id);
    await Transaction.updateMany({ user: u._id, balanceAfter: { $exists: false } }, { balanceAfter: fresh.walletBalance });
  }

  // Notifications
  const bdemo = await Booking.findOne({ customer: demoCust._id, status: 'Accepted' });
  const jobReq = await Booking.findOne({ providerUser: demoProv.user._id, status: 'Requested' });
  await Notification.insertMany([
    { user: demoCust._id, title: 'Booking accepted', body: 'Your electrician accepted the booking.', titleUr: 'بکنگ قبول', bodyUr: 'آپ کے الیکٹریشن نے بکنگ قبول کر لی۔', type: 'booking', booking: bdemo?._id },
    { user: demoCust._id, title: 'Welcome to Sahulat', body: 'Your Sahulat Wallet is loaded with demo credit (simulated).', titleUr: 'سہولت میں خوش آمدید', bodyUr: 'آپ کے سہولت والٹ میں فرضی رقم موجود ہے۔', type: 'info', read: true },
    { user: demoProv.user._id, title: 'New job request', body: `${customers[2].name} · ${customers[2].area}`, titleUr: 'نئی جاب درخواست', bodyUr: `${customers[2].name} · ${customers[2].area}`, type: 'job', booking: jobReq?._id },
    { user: demoProv.user._id, title: 'Payment received', body: 'Rs 1800 credited (simulated).', titleUr: 'ادائیگی موصول', bodyUr: 'Rs 1800 جمع ہو گئے (فرضی)۔', type: 'payment', read: true },
    { user: admin._id, title: 'New provider application', body: 'Tariq Jameel applied as Electrician (UPS & Solar)', titleUr: 'نئی فراہم کنندہ درخواست', bodyUr: 'طارق جمیل نے درخواست دی', type: 'verification' },
  ]);

  console.log(`Seed complete: ${await Booking.countDocuments()} bookings, ${await User.countDocuments()} users.`);
  console.log(`Demo logins (password ${PASSWORD}): customer@sahulat.pk | provider@sahulat.pk | admin@sahulat.pk`);
  await mongoose.disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await mongoose.disconnect();
  process.exit(1);
});
