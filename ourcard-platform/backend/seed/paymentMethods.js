const mongoose = require('mongoose');
const PaymentMethod = require('../models/PaymentMethod');
require('dotenv').config();

const defaultPaymentMethods = [
  {
    name: 'Commercial Bank ETB',
    slug: 'commercial-bank-etb-manual',
    type: 'manual',
    currency: 'ETB',
    accountDetails: {
      bankName: 'Commercial Bank of Ethiopia',
      accountNumber: '1000123456789',
      accountHolder: 'OurCard Technologies PLC',
      branch: 'Bole Branch, Addis Ababa',
      swiftCode: 'CBETETAA'
    },
    minAmount: 1100,
    maxAmount: 2000000,
    fixedCharge: 500,
    percentCharge: 7,
    dailyLimit: 10000000,
    monthlyLimit: 50000000,
    exchangeRate: 181,
    instructions: [
      'Go to Commercial Bank of Ethiopia branch or use CBE mobile banking',
      'Transfer exactly the ETB amount shown',
      'Use the reference number provided',
      'Take screenshot of successful transfer',
      'Upload screenshot and wait for verification'
    ],
    status: 'active',
    icon: '🏦'
  },
  {
    name: 'Binance USD',
    slug: 'binance-usd-manual',
    type: 'manual',
    currency: 'USD',
    accountDetails: {
      walletAddress: '0x742d35Cc6634C0532925a3b844Bc9e98F5e4F5A1',
      network: 'BEP20',
      cryptoType: 'USDT'
    },
    minAmount: 20,
    maxAmount: 1000,
    fixedCharge: 5,
    percentCharge: 8,
    dailyLimit: 10000,
    monthlyLimit: 50000,
    exchangeRate: 1,
    instructions: [
      'Open Binance app or website',
      'Send USDT via BEP20 network only',
      'Amount to send: Requested Amount + $5 fee',
      'Wallet Address: 0x742d35Cc6634C0532925a3b844Bc9e98F5e4F5A1',
      'Copy transaction hash after sending',
      'Enter transaction hash in the form'
    ],
    status: 'active',
    icon: '🪙'
  },
  {
    name: 'Telebirr ETB',
    slug: 'telebirr-etb-manual',
    type: 'manual',
    currency: 'ETB',
    accountDetails: {
      phoneNumber: '+251911234567',
      merchantName: 'OurCard'
    },
    minAmount: 1000,
    maxAmount: 1365900,
    fixedCharge: 500,
    percentCharge: 6,
    dailyLimit: 100000,
    monthlyLimit: 500000,
    exchangeRate: 182,
    instructions: [
      'Open Telebirr app',
      'Send money to: +251911234567',
      'Enter exact ETB amount',
      'Add reference number in note/message',
      'Take screenshot after successful transfer',
      'Upload screenshot for verification'
    ],
    status: 'active',
    icon: '📱'
  },
  {
    name: 'Bank Of Abyssinia ETB',
    slug: 'bank-of-abyssinia-etb-manual',
    type: 'manual',
    currency: 'ETB',
    accountDetails: {
      bankName: 'Bank of Abyssinia',
      accountNumber: '0135792468',
      accountHolder: 'OurCard Technologies PLC',
      branch: 'Bole Branch',
      swiftCode: 'ABYSETAA'
    },
    minAmount: 1600,
    maxAmount: 200000,
    fixedCharge: 500,
    percentCharge: 6,
    dailyLimit: 100000,
    monthlyLimit: 500000,
    exchangeRate: 182,
    instructions: [
      'Visit any Bank of Abyssinia branch',
      'Use mobile or internet banking',
      'Transfer exact ETB amount',
      'Use reference number provided',
      'Keep receipt/screenshot',
      'Upload proof for verification'
    ],
    status: 'active',
    icon: '🏦'
  },
  {
    name: 'Awash Bank BIRR',
    slug: 'awash-bank-birr-manual',
    type: 'manual',
    currency: 'BIRR',
    accountDetails: {
      bankName: 'Awash Bank',
      accountNumber: '0246813579',
      accountHolder: 'OurCard Technologies',
      branch: 'Bole Branch',
      swiftCode: 'AWSHETAA'
    },
    minAmount: 1050,
    maxAmount: 200000,
    fixedCharge: 500,
    percentCharge: 8,
    dailyLimit: 100000,
    monthlyLimit: 500000,
    exchangeRate: 182,
    instructions: [
      'Go to Awash Bank branch or use mobile banking',
      'Transfer the exact BIRR amount',
      'Include reference number in transaction',
      'Take screenshot of successful transfer',
      'Upload proof for admin verification'
    ],
    status: 'active',
    icon: '🏦'
  }
];

const seedPaymentMethods = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');
    
    // Clear existing methods
    await PaymentMethod.deleteMany({});
    console.log('Cleared existing payment methods');
    
    // Insert default methods
    for (const method of defaultPaymentMethods) {
      const newMethod = new PaymentMethod(method);
      await newMethod.save();
      console.log(`Added payment method: ${method.name}`);
    }
    
    console.log('✅ Payment methods seeded successfully');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding payment methods:', error);
    process.exit(1);
  }
};

seedPaymentMethods();