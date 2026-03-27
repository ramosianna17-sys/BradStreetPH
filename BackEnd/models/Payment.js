const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  order_id: { type: String, required: true },
  order_number: String,
  customer_email: { type: String, required: true },
  amount: { type: Number, required: true },
  method: { type: String, enum: ['bank_transfer','credit_card','gcash','maya'], default: 'bank_transfer' },
  reference_number: String,
  proof_url: String,
  status: { type: String, enum: ['pending','verified','rejected'], default: 'pending' },
  notes: String
}, { timestamps: true });

module.exports = mongoose.model('Payment', paymentSchema);