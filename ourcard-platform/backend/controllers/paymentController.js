const PaymentMethod = require('../models/PaymentMethod');
const Deposit = require('../models/Deposit');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const crypto = require('crypto');

// Get all active payment methods for user
exports.getPaymentMethods = async (req, res) => {
  try {
    // Get active payment methods
    const paymentMethods = await PaymentMethod.find({ 
      status: 'active' 
    }).sort({ createdAt: -1 });
    
    // Format for frontend
    const formattedMethods = paymentMethods.map(method => ({
      value: method.slug,
      name: method.name,
      data_currency: method.currency,
      data_min_amount: method.minAmount,
      data_max_amount: method.maxAmount,
      data_percent_charge: method.percentCharge,
      data_fixed_charge: method.fixedCharge,
      data_rate: method.exchangeRate,
      data_crypto: method.currency === 'USDT' || method.currency === 'BTC' || method.currency === 'ETH' ? 1 : 0,
      data_daily_limit: method.dailyLimit,
      data_monthly_limit: method.monthlyLimit,
      data_currency_id: method._id,
      type: method.type,
      icon: method.icon || '🏦',
      instructions: method.instructions || []
    }));
    
    res.json({
      success: true,
      methods: formattedMethods
    });
  } catch (error) {
    console.error('Error fetching payment methods:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching payment methods' 
    });
  }
};

// Calculate deposit fees and amounts
exports.calculateDeposit = async (req, res) => {
  try {
    const { amount, methodSlug } = req.body;
    
    if (!amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid amount'
      });
    }
    
    // Get payment method
    const paymentMethod = await PaymentMethod.findOne({ slug: methodSlug });
    if (!paymentMethod) {
      return res.status(404).json({
        success: false,
        message: 'Payment method not found'
      });
    }
    
    // Validate amount
    if (amount < paymentMethod.minAmount) {
      return res.status(400).json({
        success: false,
        message: `Minimum amount is ${paymentMethod.minAmount}`
      });
    }
    
    if (amount > paymentMethod.maxAmount) {
      return res.status(400).json({
        success: false,
        message: `Maximum amount is ${paymentMethod.maxAmount}`
      });
    }
    
    // Calculate fees
    const fixedCharge = paymentMethod.fixedCharge || 0;
    const percentCharge = (amount * paymentMethod.percentCharge) / 100;
    const totalCharge = fixedCharge + percentCharge;
    
    // Calculate amounts
    const exchangeRate = paymentMethod.exchangeRate || 1;
    const convertedAmount = amount * exchangeRate;
    const payableAmount = convertedAmount + totalCharge;
    const willGetAmount = amount;
    
    res.json({
      success: true,
      calculation: {
        amount: parseFloat(amount),
        currency: paymentMethod.currency,
        exchangeRate: exchangeRate,
        fixedCharge: fixedCharge,
        percentCharge: paymentMethod.percentCharge,
        totalCharge: totalCharge,
        convertedAmount: convertedAmount,
        payableAmount: payableAmount,
        willGetAmount: willGetAmount,
        minAmount: paymentMethod.minAmount,
        maxAmount: paymentMethod.maxAmount,
        dailyLimit: paymentMethod.dailyLimit,
        monthlyLimit: paymentMethod.monthlyLimit
      }
    });
  } catch (error) {
    console.error('Error calculating deposit:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error calculating deposit' 
    });
  }
};

// Get user's deposit limits
exports.getDepositLimits = async (req, res) => {
  try {
    const userId = req.user._id;
    const { methodSlug } = req.query;
    
    if (!methodSlug) {
      return res.status(400).json({
        success: false,
        message: 'Payment method is required'
      });
    }
    
    // Get payment method
    const paymentMethod = await PaymentMethod.findOne({ slug: methodSlug });
    if (!paymentMethod) {
      return res.status(404).json({
        success: false,
        message: 'Payment method not found'
      });
    }
    
    // Calculate daily usage
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const dailyDeposits = await Deposit.aggregate([
      {
        $match: {
          user: userId,
          paymentMethod: paymentMethod._id,
          status: 'approved',
          createdAt: { $gte: today }
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$willGetAmount' }
        }
      }
    ]);
    
    const dailyUsed = dailyDeposits[0]?.total || 0;
    const dailyRemaining = paymentMethod.dailyLimit === 0 ? 
      'Unlimited' : 
      Math.max(0, paymentMethod.dailyLimit - dailyUsed);
    
    // Calculate monthly usage
    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    
    const monthlyDeposits = await Deposit.aggregate([
      {
        $match: {
          user: userId,
          paymentMethod: paymentMethod._id,
          status: 'approved',
          createdAt: { $gte: firstDayOfMonth }
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$willGetAmount' }
        }
      }
    ]);
    
    const monthlyUsed = monthlyDeposits[0]?.total || 0;
    const monthlyRemaining = paymentMethod.monthlyLimit === 0 ? 
      'Unlimited' : 
      Math.max(0, paymentMethod.monthlyLimit - monthlyUsed);
    
    res.json({
      success: true,
      limits: {
        daily: {
          limit: paymentMethod.dailyLimit,
          used: dailyUsed,
          remaining: dailyRemaining
        },
        monthly: {
          limit: paymentMethod.monthlyLimit,
          used: monthlyUsed,
          remaining: monthlyRemaining
        },
        perTransaction: {
          min: paymentMethod.minAmount,
          max: paymentMethod.maxAmount
        }
      }
    });
  } catch (error) {
    console.error('Error fetching limits:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching limits' 
    });
  }
};

// Submit deposit request
exports.submitDeposit = async (req, res) => {
  try {
    const { amount, methodSlug, transactionId, senderInfo, notes } = req.body;
    const userId = req.user._id;
    const proofImage = req.file;
    
    if (!amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid amount'
      });
    }
    
    if (!methodSlug) {
      return res.status(400).json({
        success: false,
        message: 'Payment method is required'
      });
    }
    
    // Get payment method
    const paymentMethod = await PaymentMethod.findOne({ slug: methodSlug });
    if (!paymentMethod) {
      return res.status(404).json({
        success: false,
        message: 'Payment method not found'
      });
    }
    
    // Validate amount
    if (amount < paymentMethod.minAmount) {
      return res.status(400).json({
        success: false,
        message: `Minimum amount is ${paymentMethod.minAmount}`
      });
    }
    
    if (amount > paymentMethod.maxAmount) {
      return res.status(400).json({
        success: false,
        message: `Maximum amount is ${paymentMethod.maxAmount}`
      });
    }
    
    // Calculate fees
    const fixedCharge = paymentMethod.fixedCharge || 0;
    const percentCharge = (amount * paymentMethod.percentCharge) / 100;
    const totalCharge = fixedCharge + percentCharge;
    const exchangeRate = paymentMethod.exchangeRate || 1;
    const convertedAmount = amount * exchangeRate;
    const payableAmount = convertedAmount + totalCharge;
    const willGetAmount = amount;
    
    // Generate reference
    const reference = `DEP${Date.now()}${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    
    // Create deposit
    const deposit = new Deposit({
      user: userId,
      paymentMethod: paymentMethod._id,
      requestedAmount: amount,
      currency: paymentMethod.currency,
      exchangeRate: exchangeRate,
      convertedAmount: convertedAmount,
      fixedCharge: fixedCharge,
      percentCharge: paymentMethod.percentCharge,
      totalCharge: totalCharge,
      payableAmount: payableAmount,
      willGetAmount: willGetAmount,
      proofImage: proofImage ? `/uploads/proofs/${proofImage.filename}` : null,
      transactionId: transactionId || '',
      senderInfo: senderInfo || '',
      notes: notes || '',
      status: 'pending'
    });
    
    await deposit.save();
    
    // Create transaction record
    const transaction = new Transaction({
      user: userId,
      type: 'deposit',
      amount: 0, // Will be updated when approved
      currency: 'USD',
      fee: totalCharge,
      status: 'pending',
      paymentMethod: paymentMethod.slug,
      reference: reference,
      description: `Deposit via ${paymentMethod.name} - ${reference}`,
      metadata: {
        depositId: deposit._id,
        requestedAmount: amount,
        paymentMethod: paymentMethod.name,
        proofImage: deposit.proofImage
      }
    });
    
    await transaction.save();
    
    // Update deposit with transaction reference
    deposit.metadata = { transactionId: transaction._id };
    await deposit.save();
    
    res.json({
      success: true,
      message: 'Deposit request submitted successfully',
      data: {
        depositId: deposit._id,
        reference: reference,
        amount: amount,
        payableAmount: payableAmount,
        currency: paymentMethod.currency,
        status: 'pending',
        instructions: paymentMethod.instructions || [
          `Send ${payableAmount.toFixed(2)} ${paymentMethod.currency}`,
          'Use reference: ' + reference,
          'Take screenshot after payment',
          'Wait for admin verification'
        ]
      }
    });
  } catch (error) {
    console.error('Error submitting deposit:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error submitting deposit request' 
    });
  }
};

// Get user's deposit history
exports.getDepositHistory = async (req, res) => {
  try {
    const userId = req.user._id;
    const { status, limit = 10, page = 1 } = req.query;
    
    const query = { user: userId };
    if (status) query.status = status;
    
    const skip = (page - 1) * limit;
    
    const deposits = await Deposit.find(query)
      .populate('paymentMethod', 'name currency icon')
      .populate('approvedBy', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await Deposit.countDocuments(query);
    
    res.json({
      success: true,
      data: deposits,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Error fetching deposit history:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching deposit history' 
    });
  }
};

// Get user transactions
exports.getUserTransactions = async (req, res) => {
  try {
    const userId = req.user._id;
    const { type, status, limit = 10, page = 1 } = req.query;
    
    const query = { user: userId };
    if (type) query.type = type;
    if (status) query.status = status;
    
    const skip = (page - 1) * limit;
    
    const transactions = await Transaction.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await Transaction.countDocuments(query);
    
    res.json({
      success: true,
      data: transactions,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Error fetching transactions:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching transactions' 
    });
  }
};