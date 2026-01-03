const express = require('express');
const router = express.Router();
const paymentMethodController = require('../../controllers/admin/paymentMethodController');
const auth = require('../../middleware/auth');
const admin = require('../../middleware/admin');

// Payment methods management
router.get('/payment-methods', auth, admin, paymentMethodController.getAllPaymentMethods);
router.post('/payment-methods', auth, admin, paymentMethodController.createPaymentMethod);
router.put('/payment-methods/:id', auth, admin, paymentMethodController.updatePaymentMethod);
router.delete('/payment-methods/:id', auth, admin, paymentMethodController.deletePaymentMethod);
router.put('/payment-methods/:id/status', auth, admin, paymentMethodController.toggleStatus);

module.exports = router;