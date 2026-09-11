const mongoose = require('mongoose');

const SaleItemSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
  },
  productName: String,
  quantity: {
    type: Number,
    required: true,
    min: 1,
  },
  unitPrice: {
    type: Number,
    required: true,
    min: 0,
  },
  purchasePrice: {
    type: Number,
    default: 0, 
  },
  subtotal: {
    type: Number,
    required: true,
  },
});

const SaleSchema = new mongoose.Schema({
  invoiceNo: {
    type: String,
    required: [true, 'Invoice number is required'],
    trim: true,
  },
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer',
    required: [true, 'Customer ID is required'],
  },
  items: [SaleItemSchema],

  subtotal: { type: Number, default: 0 },
  discount: { type: Number, default: 0 },
  tax: { type: Number, default: 0 },
  shipping: { type: Number, default: 0 },
  grandTotal: { type: Number, default: 0 },

  paidAmount: { type: Number, default: 0 },
  dueAmount: { type: Number, default: 0 },
  changeAmount: { type: Number, default: 0 }, 

  paymentMethod: {
    type: String,
    enum: ['cash', 'bank', 'mobile', 'cheque', 'other'],
    default: 'cash',
  },
  paymentStatus: {
    type: String,
    enum: ['paid', 'partial', 'due'],
    default: 'due',
  },
  saleDate: {
    type: Date,
    default: Date.now,
  },
  note: { type: String, default: '' },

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

// Unique invoiceNo per business
SaleSchema.index({ invoiceNo: 1, businessId: 1 }, { unique: true });

module.exports = mongoose.model('Sale', SaleSchema);