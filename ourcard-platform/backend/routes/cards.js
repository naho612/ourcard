const express = require('express');
const router = express.Router();
const cardController = require('../controllers/cardController');
const auth = require('../middleware/auth');

// Create virtual card
router.post('/create', auth, cardController.createCard);

// Get user cards
router.get('/', auth, cardController.getUserCards);

// Get specific card
router.get('/:id', auth, cardController.getCardById);

// Top up card
router.post('/topup', auth, cardController.topUpCard);

// Block/unblock card
router.put('/:cardId/status', auth, cardController.toggleCardStatus);

module.exports = router;