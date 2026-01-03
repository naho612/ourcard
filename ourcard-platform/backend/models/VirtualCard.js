const mongoose = require('mongoose');

const virtualCardSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  cardNumber: {
    type: String,
    required: true,
    unique: true
  },
  cvv: {
    type: String,
    required: true
  },
  expiryDate: {
    type: String,
    required: true
  },
  cardHolder: {
    type: String,
    required: true
  },
  cardType: {
    type: String,
    enum: ['visa', 'mastercard'],
    default: 'visa'
  },
  balance: {
    type: Number,
    default: 0,
    min: 0
  },
  currency: {
    type: String,
    default: 'USD'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isOneTime: {
    type: Boolean,
    default: false
  },
  usedAmount: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  lastUsed: Date
});

// Indexes
virtualCardSchema.index({ user: 1, isActive: 1 });
virtualCardSchema.index({ cardNumber: 1 });

// Remove sensitive data from JSON response
virtualCardSchema.methods.toJSON = function() {
  const obj = this.toObject();
  delete obj.cvv;
  delete obj.__v;
  return obj;
};

module.exports = mongoose.model('VirtualCard', virtualCardSchema);