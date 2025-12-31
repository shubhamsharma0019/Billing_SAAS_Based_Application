const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const {
  getAllQuotations,
  getQuotationById,
  createQuotation,
  updateQuotation,
  deleteQuotation
} = require('../controllers/quotationController');

router.get('/', authenticateToken, getAllQuotations);
router.get('/:id', authenticateToken, getQuotationById);
router.post('/', authenticateToken, createQuotation);
router.put('/:id', authenticateToken, updateQuotation);
router.delete('/:id', authenticateToken, deleteQuotation);

module.exports = router;
