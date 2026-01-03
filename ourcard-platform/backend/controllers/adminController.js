const User = require('../models/User');
const Transaction = require('../models/Transaction');
const Deposit = require('../models/Deposit');
const VirtualCard = require('../models/VirtualCard');

// Dashboard statistics
exports.getDashboardStats = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    // Total users
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ isActive: true });
    const newUsersToday = await User.countDocuments({
      createdAt: { $gte: today }
    });
    
    // Total transactions
    const totalTransactions = await Transaction.countDocuments();
    const pendingTransactions = await Transaction.countDocuments({
      status: 'pending'
    });
    
    // Total deposits
    const totalDeposits = await Deposit.countDocuments();
    const pendingDeposits = await Deposit.countDocuments({
      status: 'pending'
    });
    
    // Revenue calculations
    const revenueResult = await Transaction.aggregate([
      {
        $match: { 
          status: 'completed',
          fee: { $gt: 0 }
        }
      },
      {
        $group: {
          _id: null,
          totalFees: { $sum: '$fee' },
          totalVolume: { $sum: '$amount' }
        }
      }
    ]);
    
    const totalFees = revenueResult[0]?.totalFees || 0;
    const totalVolume = Math.abs(revenueResult[0]?.totalVolume || 0);
    
    // Recent deposits for approval
    const recentDeposits = await Deposit.find({ status: 'pending' })
      .populate('user', 'name email phone')
      .populate('paymentMethod', 'name')
      .sort({ createdAt: -1 })
      .limit(10);
    
    // Recent users
    const recentUsers = await User.find()
      .select('name email phone walletBalance createdAt lastLogin')
      .sort({ createdAt: -1 })
      .limit(10);
    
    // Daily stats
    const dailyStats = await Transaction.aggregate([
      {
        $match: {
          status: 'completed',
          createdAt: { $gte: today }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          count: { $sum: 1 },
          totalAmount: { $sum: "$amount" },
          totalFees: { $sum: "$fee" }
        }
      }
    ]);
    
    res.json({
      success: true,
      data: {
        stats: {
          totalUsers,
          activeUsers,
          newUsersToday,
          totalTransactions,
          pendingTransactions,
          totalDeposits,
          pendingDeposits,
          totalFees,
          totalVolume
        },
        recentDeposits,
        recentUsers,
        dailyStats: dailyStats[0] || { count: 0, totalAmount: 0, totalFees: 0 }
      }
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching dashboard statistics' 
    });
  }
};

// Get all users
exports.getAllUsers = async (req, res) => {
  try {
    const { search, status, limit = 20, page = 1 } = req.query;
    
    const query = {};
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }
    if (status === 'active') query.isActive = true;
    if (status === 'inactive') query.isActive = false;
    if (status === 'kyc_pending') query.kycStatus = 'pending';
    if (status === 'kyc_verified') query.kycStatus = 'verified';
    
    const skip = (page - 1) * limit;
    
    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await User.countDocuments(query);
    
    res.json({
      success: true,
      data: users,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching users' 
    });
  }
};

// Update user
exports.updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { walletBalance, kycStatus, isActive, isAdmin } = req.body;
    
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    if (walletBalance !== undefined) {
      if (walletBalance < 0) {
        return res.status(400).json({
          success: false,
          message: 'Wallet balance cannot be negative'
        });
      }
      user.walletBalance = walletBalance;
    }
    
    if (kycStatus !== undefined) {
      if (!['pending', 'verified', 'rejected'].includes(kycStatus)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid KYC status'
        });
      }
      user.kycStatus = kycStatus;
    }
    
    if (isActive !== undefined) {
      user.isActive = isActive;
    }
    
    if (isAdmin !== undefined && req.user._id.toString() !== id) {
      user.isAdmin = isAdmin;
    }
    
    await user.save();
    
    res.json({
      success: true,
      message: 'User updated successfully',
      data: user
    });
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error updating user' 
    });
  }
};

// Get all transactions
exports.getAllTransactions = async (req, res) => {
  try {
    const { status, type, paymentMethod, limit = 20, page = 1 } = req.query;
    
    const query = {};
    if (status) query.status = status;
    if (type) query.type = type;
    if (paymentMethod) query.paymentMethod = paymentMethod;
    
    const skip = (page - 1) * limit;
    
    const transactions = await Transaction.find(query)
      .populate('user', 'name email phone')
      .populate('verifiedBy', 'name')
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

// Get all deposits
exports.getAllDeposits = async (req, res) => {
  try {
    const { status, limit = 20, page = 1 } = req.query;
    
    const query = {};
    if (status) query.status = status;
    
    const skip = (page - 1) * limit;
    
    const deposits = await Deposit.find(query)
      .populate('user', 'name email phone')
      .populate('paymentMethod', 'name currency')
      .populate('approvedBy', 'name')
      .populate('rejectedBy', 'name')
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
    console.error('Error fetching deposits:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching deposits' 
    });
  }
};

// Approve deposit
exports.approveDeposit = async (req, res) => {
  try {
    const { id } = req.params;
    const { adminNote } = req.body;
    
    const deposit = await Deposit.findById(id)
      .populate('user')
      .populate('paymentMethod');
    
    if (!deposit) {
      return res.status(404).json({
        success: false,
        message: 'Deposit not found'
      });
    }
    
    if (deposit.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Deposit is already ${deposit.status}`
      });
    }
    
    // Update deposit
    deposit.status = 'approved';
    deposit.approvedBy = req.user._id;
    deposit.adminNote = adminNote;
    deposit.updatedAt = new Date();
    await deposit.save();
    
    // Update user wallet
    const user = deposit.user;
    user.walletBalance += deposit.willGetAmount;
    user.totalDeposited += deposit.willGetAmount;
    await user.save();
    
    // Update transaction
    const transaction = await Transaction.findOne({
      'metadata.depositId': deposit._id
    });
    
    if (transaction) {
      transaction.status = 'completed';
      transaction.amount = deposit.willGetAmount;
      transaction.verifiedBy = req.user._id;
      transaction.verifiedAt = new Date();
      await transaction.save();
    }
    
    res.json({
      success: true,
      message: 'Deposit approved successfully',
      data: deposit
    });
  } catch (error) {
    console.error('Error approving deposit:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error approving deposit' 
    });
  }
};

// Reject deposit
exports.rejectDeposit = async (req, res) => {
  try {
    const { id } = req.params;
    const { adminNote } = req.body;
    
    const deposit = await Deposit.findById(id);
    
    if (!deposit) {
      return res.status(404).json({
        success: false,
        message: 'Deposit not found'
      });
    }
    
    if (deposit.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Deposit is already ${deposit.status}`
      });
    }
    
    // Update deposit
    deposit.status = 'rejected';
    deposit.rejectedBy = req.user._id;
    deposit.adminNote = adminNote;
    deposit.updatedAt = new Date();
    await deposit.save();
    
    // Update transaction
    const transaction = await Transaction.findOne({
      'metadata.depositId': deposit._id
    });
    
    if (transaction) {
      transaction.status = 'failed';
      transaction.verifiedBy = req.user._id;
      transaction.verifiedAt = new Date();
      await transaction.save();
    }
    
    res.json({
      success: true,
      message: 'Deposit rejected successfully',
      data: deposit
    });
  } catch (error) {
    console.error('Error rejecting deposit:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error rejecting deposit' 
    });
  }
};