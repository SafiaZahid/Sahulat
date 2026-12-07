const router = require('express').Router();
const mongoose = require('mongoose');
const { Order, Transaction, User } = require('../models');
const BAZAR_CATALOG = require('../data/bazarCatalog');
const { protect, requireRole } = require('../middleware/auth');
const wrap = require('../utils/wrap');

router.use(protect, requireRole('customer'));

router.post(
  '/orders',
  wrap(async (req, res) => {
    const idempotencyKey = String(req.get('Idempotency-Key') || '').trim();
    const { items, paymentMethod, delivery } = req.body;

    if (!idempotencyKey || idempotencyKey.length > 100) {
      return res.status(400).json({ message: 'A valid Idempotency-Key header is required' });
    }
    if (!['cod', 'wallet'].includes(paymentMethod)) {
      return res.status(400).json({ message: 'Choose cash on delivery or Sahulat Wallet' });
    }
    if (!Array.isArray(items) || items.length === 0 || items.length > Object.keys(BAZAR_CATALOG).length) {
      return res.status(400).json({ message: 'Your basket is empty or invalid' });
    }

    const seen = new Set();
    const orderItems = [];
    for (const item of items) {
      const productId = String(item?.productId || '').trim();
      const product = BAZAR_CATALOG[productId];
      const quantity = Number(item?.quantity);
      if (!product || seen.has(productId) || !Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
        return res.status(400).json({ message: 'Your basket contains an invalid product or quantity' });
      }
      seen.add(productId);
      orderItems.push({
        productId,
        name: product.name,
        quantity,
        unitPrice: product.price,
        lineTotal: product.price * quantity,
      });
    }

    const deliveryFields = ['name', 'phone', 'city', 'area', 'address'];
    const cleanDelivery = Object.fromEntries(
      deliveryFields.map((field) => [field, String(delivery?.[field] || '').trim()])
    );
    cleanDelivery.notes = String(delivery?.notes || '').trim();
    if (deliveryFields.some((field) => !cleanDelivery[field])) {
      return res.status(400).json({ message: 'Complete all required delivery details' });
    }
    if (
      cleanDelivery.name.length > 80 ||
      cleanDelivery.phone.length > 30 ||
      cleanDelivery.city.length > 100 ||
      cleanDelivery.area.length > 100 ||
      cleanDelivery.address.length > 300 ||
      cleanDelivery.notes.length > 500
    ) {
      return res.status(400).json({ message: 'One or more delivery fields are too long' });
    }

    const total = orderItems.reduce((sum, item) => sum + item.lineTotal, 0);
    const session = await mongoose.startSession();
    let order = null;
    let replayed = false;
    let insufficientBalance = false;

    try {
      await session.withTransaction(async () => {
        const existing = await Order.findOne({ user: req.user._id, idempotencyKey }).session(session);
        if (existing) {
          order = existing;
          replayed = true;
          return;
        }

        let payer = null;
        if (paymentMethod === 'wallet') {
          payer = await User.findOneAndUpdate(
            { _id: req.user._id, walletBalance: { $gte: total } },
            { $inc: { walletBalance: -total } },
            { new: true, session }
          );
          if (!payer) {
            insufficientBalance = true;
            return;
          }
        }

        const id = new mongoose.Types.ObjectId();
        const newOrder = new Order({
          _id: id,
          orderNo: `SB-${id.toString().slice(-8).toUpperCase()}`,
          user: req.user._id,
          idempotencyKey,
          items: orderItems,
          total,
          paymentMethod,
          paymentStatus: paymentMethod === 'wallet' ? 'paid' : 'unpaid',
          delivery: cleanDelivery,
        });
        await newOrder.save({ session });

        if (payer) {
          await Transaction.create([{
            user: payer._id,
            type: 'payment',
            direction: 'debit',
            amount: total,
            balanceAfter: payer.walletBalance,
            order: newOrder._id,
            description: `Sahulat Bazar order ${newOrder.orderNo}`,
          }], { session });
        }
        order = newOrder;
      });
    } catch (error) {
      if (error.code !== 11000) throw error;
      order = await Order.findOne({ user: req.user._id, idempotencyKey });
      if (!order) throw error;
      replayed = true;
    } finally {
      await session.endSession();
    }

    if (insufficientBalance) {
      return res.status(402).json({ message: 'Insufficient Sahulat Wallet balance' });
    }
    if (!order) throw new Error('Bazar checkout completed without an order');

    const response = { order, replayed };
    if (order.paymentMethod === 'wallet') {
      const customer = await User.findById(req.user._id).select('walletBalance');
      response.balance = customer.walletBalance;
    }
    res.status(replayed ? 200 : 201).json(response);
  })
);

module.exports = router;
