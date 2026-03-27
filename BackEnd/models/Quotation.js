const mongoose = require('mongoose');

const quotationSchema = new mongoose.Schema({
  quote_number: String,
  customer_email: { type: String, required: true },
  customer_name: { type: String, required: true },
  description: { type: String, required: true },
  items: [{
    description: String,
    quantity: Number,
    unit_price: Number,
    total: Number
  }],
  total_amount: Number,
  status: { type: String, enum: ['requested','preparing','sent','accepted','rejected','expired'], default: 'requested' },
  admin_notes: String,
  valid_until: Date
}, { timestamps: true });

quotationSchema.pre('save', async function(next) {
  if (!this.quote_number) {
    this.quote_number = 'QT-' + Date.now();
  }
  next();
});

module.exports = mongoose.model('Quotation', quotationSchema);