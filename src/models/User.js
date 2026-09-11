const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true],
    trim: true,
  },
  email: {
    type: String,
    required: [true],
    unique: true,
    lowercase: true,
    match: [/\S+@\S+\.\S+/],
  },
  password: {
    type: String,
    required: [true],
    minlength: [6],
    select: false, // default query no password
  },
  role: {
    type: String,
    enum: ['super_admin', 'business_admin', 'staff'],
    default: 'business_admin',
  },
  businessId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Business',
    // null for now
  },
  status: {
    type: String,
    enum: ['active', 'inactive'],
    default: 'active',
  },
}, {
  timestamps: true, 
});


UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});


UserSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', UserSchema);