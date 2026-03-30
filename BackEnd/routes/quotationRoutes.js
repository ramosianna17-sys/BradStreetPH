const router = require('express').Router();
const Quotation = require('../models/Quotation');
const auth = require('../middleware/auth');

router.get('/my', auth, async (req, res) => {
  const quotes = await Quotation.find({ customer_email: req.user.email }).sort('-createdAt');
  res.json(quotes);
});

router.get('/', auth, async (req, res) => {
  const quotes = await Quotation.find().sort('-createdAt');
  res.json(quotes);
});

router.post('/', auth, async (req, res) => {
  const quote = await Quotation.create(req.body);
  res.json(quote);
});

router.put('/:id', auth, async (req, res) => {
  const quote = await Quotation.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json(quote);
});

module.exports = router;