const router = require('express').Router();
const Payment = require('../models/Payment');
const auth = require('../middleware/auth');

router.get('/my', auth, async (req, res) => {
  const payments = await Payment.find({ customer_email: req.user.email }).sort('-createdAt');
  res.json(payments);
});

router.get('/', auth, async (req, res) => {
  const payments = await Payment.find().sort('-createdAt');
  res.json(payments);
});

router.post('/', auth, async (req, res) => {
  const payment = await Payment.create(req.body);
  res.json(payment);
});

router.put('/:id', auth, async (req, res) => {
  const payment = await Payment.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json(payment);
});

module.exports = router;