const mongoose = require('mongoose');

const depositSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  paymentMethod: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'PaymentMethod',
    required: true
  },
  
  // Amounts
  requestedAmount: {
    type: Number,
    required: [true, 'Amount is required'],
    min: [5, 'Minimum amount is $5']
  },
  currency: {
    type: String,
    default: 'USD'
  },
  exchangeRate: Number,
  convertedAmount: Number,
  
  // Fees
  fixedCharge: Number,
  percentCharge: Number,
  totalCharge: Number,
  payableAmount: Number,
  willGetAmount: Number,
  
  // Status
  status: {
    type: String,
    enum: ['pending', 'processing', 'approved', 'rejected', 'cancelled'],
    default: 'pending'
  },
  
  // User's proof
  proofImage: String,
  transactionId: String,
  senderInfo: String,
  notes: String,
  
  // Admin actions
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  rejectedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  adminNote: String,
  
  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes
depositSchema.index({ user: 1, status: 1 });
depositSchema.index({ status: 1 });
depositSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Deposit', depositSchema);