const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Product name is required'],
    trim: true,
  },
  sku: {
    type: String,
    trim: true,
    // SKU = Stock Keeping Unit
  },
  barcode: {
    type: String,
    trim: true,
  },
  category: {
    type: String,
    trim: true,
    default: 'General',
  },
  brand: {
    type: String,
    trim: true,
    default: '',
  },
  unit: {
    type: String,
    default: 'pcs', // pcs, kg, litre, box
  },
  purchasePrice: {
    type: Number,
    required: [true, 'Purchase price is required'],
    default: 0,
    min: 0,
  },
  sellingPrice: {
    type: Number,
    required: [true, 'Selling price is required'],
    default: 0,
    min: 0,
  },
  stock: {
    type: Number,
    default: 0,
    min: 0,
  },
  alertQuantity: {
    type: Number,
    default: 5,
  },
  image: {
    type: String,
    default: '',
  },
  description: {
    type: String,
    default: '',
  },
  status: {
    type: String,
    enum: ['active', 'inactive'],
    default: 'active',
  },
 
  businessId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Business',
    required: [true, 'Business ID is required'],
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
}, {
  timestamps: true,
});


ProductSchema.index({ sku: 1, businessId: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model('Product', ProductSchema);