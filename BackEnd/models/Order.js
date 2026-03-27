const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  order_number: String,
  customer_email: { type: String, required: true },
  customer_name: { type: String, required: true },
  items: [{
    product_id: String,
    product_name: String,
    quantity: Number,
    unit_price: Number,
    total: Number
  }],
  total_amount: { type: Number, required: true },
  status: { type: String, enum: ['pending','confirmed','in_production','quality_check','ready_for_delivery','shipped','delivered','cancelled'], default: 'pending' },
  payment_status: { type: String, enum: ['unpaid','partial','paid'], default: 'unpaid' },
  notes: String,
  delivery_address: String,
  estimated_delivery: Date
}, { timestamps: true });

// Auto-generate order number
orderSchema.pre('save', async function(next) {
  if (!this.order_number) {
    this.order_number = 'ORD-' + Date.now();
  }
  next();
});

module.exports = mongoose.model('Order', orderSchema);