const mongoose = require('mongoose');

const paymentMethodSchema = new mongoose.Schema({
  // Basic info
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true
  },
  slug: {
    type: String,
    required: [true, 'Slug is required'],
    unique: true,
    lowercase: true,
    trim: true
  },
  type: {
    type: String,
    enum: ['manual', 'automatic'],
    default: 'manual'
  },
  currency: {
    type: String,
    required: [true, 'Currency is required'],
    uppercase: true
  },
  
  // Admin account details
  accountDetails: {
    // For bank transfers
    bankName: String,
    accountNumber: String,
    accountHolder: String,
    branch: String,
    swiftCode: String,
    
    // For mobile money
    phoneNumber: String,
    merchantName: String,
    
    // For Binance/crypto
    walletAddress: String,
    network: String,
    cryptoType: String,
    
    // For payment gateways
    merchantId: String,
    apiKey: String
  },
  
  // Fees and limits
  minAmount: {
    type: Number,
    default: 5,
    min: 1
  },
  maxAmount: {
    type: Number,
    default: 10000,
    min: 5
  },
  fixedCharge: {
    type: Number,
    default: 0,
    min: 0
  },
  percentCharge: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  
  // Limits
  dailyLimit: {
    type: Number,
    default: 10000,
    min: 0
  },
  monthlyLimit: {
    type: Number,
    default: 50000,
    min: 0
  },
  
  // Exchange rate
  exchangeRate: {
    type: Number,
    default: 55,
    min: 1
  },
  
  // Status
  status: {
    type: String,
    enum: ['active', 'inactive', 'maintenance'],
    default: 'active'
  },
  
  // Display
  icon: String,
  instructions: [String],
  note: String,
  
  // Admin control
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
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
paymentMethodSchema.index({ slug: 1 });
paymentMethodSchema.index({ status: 1 });
paymentMethodSchema.index({ currency: 1 });

module.exports = mongoose.model('PaymentMethod', paymentMethodSchema);