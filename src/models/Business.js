const mongoose = require('mongoose');

const BusinessSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true],
    trim: true,
  },
  subdomain: {
    type: String,
    required: [true],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^[a-z0-9-]+$/],
  },
  logo: {
    type: String, // Logo URL
    default: '',
  },
  themeColor: {
    type: String,
    default: '#1890ff',
  },
  currency: {
    type: String,
    default: 'BDT',
  },
  address: {
    type: String,
    default: '',
  },
  phone: {
    type: String,
    default: '',
  },
  email: {
    type: String,
    lowercase: true,
    trim: true,
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true, // Owner of the business must be a registered user
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'suspended'],
    default: 'active',
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Business', BusinessSchema);