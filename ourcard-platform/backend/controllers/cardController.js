const VirtualCard = require('../models/VirtualCard');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const crypto = require('crypto');

// Generate random card number (Visa starts with 4)
const generateCardNumber = () => {
  const prefix = '4'; // Visa cards start with 4
  const middle = Array.from({ length: 14 }, () => 
    Math.floor(Math.random() * 10)
  ).join('');
  const lastDigit = Math.floor(Math.random() * 10);
  return prefix + middle + lastDigit;
};

const generateCVV = () => {
  return Array.from({ length: 3 }, () => 
    Math.floor(Math.random() * 10)
  ).join('');
};

const generateExpiryDate = () => {
  const date = new Date();
  date.setFullYear(date.getFullYear() + 3);
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear().toString().slice(-2);
  return `${month}/${year}`;
};

// Create virtual card
exports.createCard = async (req, res) => {
  try {
    const { amount, currency = 'USD', cardType = 'visa', isOneTime = false } = req.body;
    const userId = req.user._id;
    
    if (!amount || amount < 5) {
      return res.status(400).json({
        success: false,
        message: 'Minimum card amount is $5'
      });
    }
    
    // Check user balance
    const user = await User.findById(userId);
    if (user.walletBalance < amount) {
      return res.status(400).json({
        success: false,
        message: 'Insufficient balance'
      });
    }
    
    // Generate card details
    const cardDetails = {
      cardNumber: generateCardNumber(),
      cvv: generateCVV(),
      expiryDate: generateExpiryDate(),
      cardHolder: user.name.toUpperCase(),
      cardType: cardType.toLowerCase(),
      balance: amount,
      currency,
      isOneTime
    };
    
    // Create card
    const card = new VirtualCard({
      user: userId,
      ...cardDetails
    });
    
    await card.save();
    
    // Deduct from user wallet
    user.walletBalance -= amount;
    await user.save();
    
    // Generate reference
    const reference = `CARD${Date.now()}${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    
    // Create transaction
    const transaction = new Transaction({
      user: userId,
      type: 'card_purchase',
      amount: -amount,
      currency,
      fee: 2, // $2 card creation fee
      status: 'completed',
      paymentMethod: 'system',
      reference: reference,
      description: `Virtual ${cardType.toUpperCase()} card purchase`
    });
    
    await transaction.save();
    
    res.status(201).json({
      success: true,
      message: 'Virtual card created successfully',
      data: {
        id: card._id,
        cardNumber: card.cardNumber,
        cvv: card.cvv,
        expiryDate: card.expiryDate,
        cardHolder: card.cardHolder,
        balance: card.balance,
        currency: card.currency,
        cardType: card.cardType,
        isActive: card.isActive,
        reference: reference
      }
    });
  } catch (error) {
    console.error('Error creating card:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error creating virtual card' 
    });
  }
};

// Get user cards
exports.getUserCards = async (req, res) => {
  try {
    const cards = await VirtualCard.find({ user: req.user._id })
      .select('-cvv')
      .sort({ createdAt: -1 });
    
    res.json({
      success: true,
      data: cards
    });
  } catch (error) {
    console.error('Error fetching cards:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching virtual cards' 
    });
  }
};

// Get card by ID
exports.getCardById = async (req, res) => {
  try {
    const card = await VirtualCard.findOne({
      _id: req.params.id,
      user: req.user._id
    }).select('-cvv');
    
    if (!card) {
      return res.status(404).json({
        success: false,
        message: 'Card not found'
      });
    }
    
    res.json({
      success: true,
      data: card
    });
  } catch (error) {
    console.error('Error fetching card:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching card details' 
    });
  }
};

// Top up card
exports.topUpCard = async (req, res) => {
  try {
    const { cardId, amount } = req.body;
    const userId = req.user._id;
    
    if (!amount || amount < 1) {
      return res.status(400).json({
        success: false,
        message: 'Minimum top-up amount is $1'
      });
    }
    
    // Check user balance
    const user = await User.findById(userId);
    if (user.walletBalance < amount) {
      return res.status(400).json({
        success: false,
        message: 'Insufficient balance'
      });
    }
    
    // Find card
    const card = await VirtualCard.findOne({
      _id: cardId,
      user: userId
    });
    
    if (!card) {
      return res.status(404).json({
        success: false,
        message: 'Card not found'
      });
    }
    
    // Update card balance
    card.balance += amount;
    await card.save();
    
    // Deduct from user wallet
    user.walletBalance -= amount;
    await user.save();
    
    // Generate reference
    const reference = `TOPUP${Date.now()}${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    
    // Create transaction
    const transaction = new Transaction({
      user: userId,
      type: 'card_topup',
      amount: -amount,
      currency: card.currency,
      fee: 0,
      status: 'completed',
      paymentMethod: 'system',
      reference: reference,
      description: `Card top-up - ****${card.cardNumber.slice(-4)}`
    });
    
    await transaction.save();
    
    res.json({
      success: true,
      message: 'Card topped up successfully',
      data: {
        newBalance: card.balance,
        reference: reference
      }
    });
  } catch (error) {
    console.error('Error topping up card:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error topping up card' 
    });
  }
};

// Block/unblock card
exports.toggleCardStatus = async (req, res) => {
  try {
    const { cardId } = req.params;
    const { isActive } = req.body;
    
    const card = await VirtualCard.findOne({
      _id: cardId,
      user: req.user._id
    });
    
    if (!card) {
      return res.status(404).json({
        success: false,
        message: 'Card not found'
      });
    }
    
    card.isActive = isActive;
    await card.save();
    
    res.json({
      success: true,
      message: `Card ${isActive ? 'activated' : 'blocked'} successfully`,
      data: card
    });
  } catch (error) {
    console.error('Error updating card status:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error updating card status' 
    });
  }
};