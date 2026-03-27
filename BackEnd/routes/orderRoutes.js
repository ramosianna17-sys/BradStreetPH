const router = require('express').Router();
const Order = require('../models/Order');
const auth = require('../middleware/auth');

// Customer: get own orders
router.get('/my', auth, async (req, res) => {
  const orders = await Order.find({ customer_email: req.user.email }).sort('-createdAt');
  res.json(orders);
});

// Admin: get all orders
router.get('/', auth, async (req, res) => {
  const orders = await Order.find().sort('-createdAt');
  res.json(orders);
});

router.post('/', auth, async (req, res) => {
  const order = await Order.create(req.body);
  res.json(order);
});

router.put('/:id', auth, async (req, res) => {
  const order = await Order.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json(order);
});

module.exports = router;