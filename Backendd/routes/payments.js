const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const {
  addPayment,
  getPaymentHistory,
  deletePayment
} = require('../controllers/paymentController');

router.post('/', authenticateToken, addPayment);
router.get('/', authenticateToken, getPaymentHistory);
router.delete('/:id', authenticateToken, deletePayment);

module.exports = router;