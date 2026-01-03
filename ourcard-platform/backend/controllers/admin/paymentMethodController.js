const PaymentMethod = require('../../models/PaymentMethod');

// Get all payment methods
exports.getAllPaymentMethods = async (req, res) => {
  try {
    const { status, type, currency } = req.query;
    
    const query = {};
    if (status) query.status = status;
    if (type) query.type = type;
    if (currency) query.currency = currency;
    
    const paymentMethods = await PaymentMethod.find(query)
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email')
      .sort({ createdAt: -1 });
    
    res.json({
      success: true,
      data: paymentMethods,
      total: paymentMethods.length
    });
  } catch (error) {
    console.error('Error fetching payment methods:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching payment methods' 
    });
  }
};

// Create payment method
exports.createPaymentMethod = async (req, res) => {
  try {
    const {
      name,
      slug,
      type,
      currency,
      bankName,
      accountNumber,
      accountHolder,
      branch,
      swiftCode,
      phoneNumber,
      merchantName,
      walletAddress,
      network,
      cryptoType,
      merchantId,
      minAmount,
      maxAmount,
      fixedCharge,
      percentCharge,
      dailyLimit,
      monthlyLimit,
      exchangeRate,
      instructions,
      note,
      status
    } = req.body;
    
    // Check if slug already exists
    const existingMethod = await PaymentMethod.findOne({ slug });
    if (existingMethod) {
      return res.status(400).json({
        success: false,
        message: 'Payment method with this slug already exists'
      });
    }
    
    // Create account details object based on type
    let accountDetails = {};
    
    if (bankName) {
      accountDetails = {
        bankName,
        accountNumber,
        accountHolder,
        branch: branch || '',
        swiftCode: swiftCode || ''
      };
    } else if (phoneNumber) {
      accountDetails = {
        phoneNumber,
        merchantName: merchantName || 'OurCard'
      };
    } else if (walletAddress) {
      accountDetails = {
        walletAddress,
        network: network || 'BEP20',
        cryptoType: cryptoType || 'USDT'
      };
    } else if (merchantId) {
      accountDetails = {
        merchantId,
        apiKey: req.body.apiKey || ''
      };
    }
    
    // Create payment method
    const paymentMethod = new PaymentMethod({
      name,
      slug: slug.toLowerCase().replace(/\s+/g, '-'),
      type,
      currency,
      accountDetails,
      minAmount: parseFloat(minAmount) || 5,
      maxAmount: parseFloat(maxAmount) || 10000,
      fixedCharge: parseFloat(fixedCharge) || 0,
      percentCharge: parseFloat(percentCharge) || 0,
      dailyLimit: parseFloat(dailyLimit) || 10000,
      monthlyLimit: parseFloat(monthlyLimit) || 50000,
      exchangeRate: parseFloat(exchangeRate) || 55,
      instructions: instructions ? instructions.split('\n').filter(i => i.trim()) : [],
      note,
      status: status || 'active',
      createdBy: req.user._id
    });
    
    await paymentMethod.save();
    
    res.status(201).json({
      success: true,
      message: 'Payment method created successfully',
      data: paymentMethod
    });
  } catch (error) {
    console.error('Error creating payment method:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error creating payment method' 
    });
  }
};

// Update payment method
exports.updatePaymentMethod = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    
    const paymentMethod = await PaymentMethod.findById(id);
    if (!paymentMethod) {
      return res.status(404).json({
        success: false,
        message: 'Payment method not found'
      });
    }
    
    // Update account details if provided
    if (updateData.bankName || updateData.accountNumber) {
      paymentMethod.accountDetails = {
        bankName: updateData.bankName || paymentMethod.accountDetails.bankName,
        accountNumber: updateData.accountNumber || paymentMethod.accountDetails.accountNumber,
        accountHolder: updateData.accountHolder || paymentMethod.accountDetails.accountHolder,
        branch: updateData.branch || paymentMethod.accountDetails.branch,
        swiftCode: updateData.swiftCode || paymentMethod.accountDetails.swiftCode
      };
    } else if (updateData.phoneNumber) {
      paymentMethod.accountDetails = {
        phoneNumber: updateData.phoneNumber,
        merchantName: updateData.merchantName || 'OurCard'
      };
    } else if (updateData.walletAddress) {
      paymentMethod.accountDetails = {
        walletAddress: updateData.walletAddress,
        network: updateData.network || 'BEP20',
        cryptoType: updateData.cryptoType || 'USDT'
      };
    }
    
    // Update other fields
    if (updateData.name) paymentMethod.name = updateData.name;
    if (updateData.type) paymentMethod.type = updateData.type;
    if (updateData.currency) paymentMethod.currency = updateData.currency;
    if (updateData.minAmount !== undefined) paymentMethod.minAmount = parseFloat(updateData.minAmount);
    if (updateData.maxAmount !== undefined) paymentMethod.maxAmount = parseFloat(updateData.maxAmount);
    if (updateData.fixedCharge !== undefined) paymentMethod.fixedCharge = parseFloat(updateData.fixedCharge);
    if (updateData.percentCharge !== undefined) paymentMethod.percentCharge = parseFloat(updateData.percentCharge);
    if (updateData.dailyLimit !== undefined) paymentMethod.dailyLimit = parseFloat(updateData.dailyLimit);
    if (updateData.monthlyLimit !== undefined) paymentMethod.monthlyLimit = parseFloat(updateData.monthlyLimit);
    if (updateData.exchangeRate !== undefined) paymentMethod.exchangeRate = parseFloat(updateData.exchangeRate);
    if (updateData.instructions !== undefined) paymentMethod.instructions = updateData.instructions.split('\n').filter(i => i.trim());
    if (updateData.note !== undefined) paymentMethod.note = updateData.note;
    if (updateData.status) paymentMethod.status = updateData.status;
    
    paymentMethod.updatedBy = req.user._id;
    paymentMethod.updatedAt = new Date();
    
    await paymentMethod.save();
    
    res.json({
      success: true,
      message: 'Payment method updated successfully',
      data: paymentMethod
    });
  } catch (error) {
    console.error('Error updating payment method:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error updating payment method' 
    });
  }
};

// Delete payment method
exports.deletePaymentMethod = async (req, res) => {
  try {
    const { id } = req.params;
    
    const paymentMethod = await PaymentMethod.findById(id);
    if (!paymentMethod) {
      return res.status(404).json({
        success: false,
        message: 'Payment method not found'
      });
    }
    
    // Check if there are pending deposits
    const Deposit = require('../../models/Deposit');
    const pendingDeposits = await Deposit.countDocuments({
      paymentMethod: id,
      status: 'pending'
    });
    
    if (pendingDeposits > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete payment method with pending deposits'
      });
    }
    
    await paymentMethod.deleteOne();
    
    res.json({
      success: true,
      message: 'Payment method deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting payment method:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error deleting payment method' 
    });
  }
};

// Toggle status
exports.toggleStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    if (!['active', 'inactive', 'maintenance'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status'
      });
    }
    
    const paymentMethod = await PaymentMethod.findById(id);
    if (!paymentMethod) {
      return res.status(404).json({
        success: false,
        message: 'Payment method not found'
      });
    }
    
    paymentMethod.status = status;
    paymentMethod.updatedBy = req.user._id;
    paymentMethod.updatedAt = new Date();
    
    await paymentMethod.save();
    
    res.json({
      success: true,
      message: `Payment method ${status === 'active' ? 'activated' : status === 'inactive' ? 'deactivated' : 'set to maintenance'} successfully`,
      data: paymentMethod
    });
  } catch (error) {
    console.error('Error updating payment method status:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error updating payment method status' 
    });
  }
};