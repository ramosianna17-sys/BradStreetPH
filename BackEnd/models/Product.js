const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: String,
  category: { type: String, enum: ['panel_boards','switchgear','distribution_boards','control_panels','custom_fabrication'] },
  price: { type: Number, required: true },
  image_url: String,
  specifications: String,
  is_active: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Product', productSchema);