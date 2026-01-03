const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');

// Dashboard
router.get('/dashboard', auth, admin, adminController.getDashboardStats);

// Users
router.get('/users', auth, admin, adminController.getAllUsers);
router.put('/users/:id', auth, admin, adminController.updateUser);

// Transactions
router.get('/transactions', auth, admin, adminController.getAllTransactions);

// Deposits
router.get('/deposits', auth, admin, adminController.getAllDeposits);
router.post('/deposits/:id/approve', auth, admin, adminController.approveDeposit);
router.post('/deposits/:id/reject', auth, admin, adminController.rejectDeposit);

module.exports = router;