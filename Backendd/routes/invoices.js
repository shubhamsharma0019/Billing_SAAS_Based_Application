const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');

const {
  getAllInvoices,
  getInvoiceById,
  createInvoice,
  updateInvoice,
  deleteInvoice,
  getInvoiceByNumber
} = require('../controllers/invoiceController');

// =====================
// ROUTES
// =====================

// Get all invoices
router.get('/', authenticateToken, getAllInvoices);

// ✅ MUST COME BEFORE "/:id"
router.get(
  '/by-number/:invoiceNumber',
  authenticateToken,
  getInvoiceByNumber
);

// Get invoice by ID
router.get('/:id', authenticateToken, getInvoiceById);

// Create invoice
router.post('/', authenticateToken, createInvoice);

// Update invoice
router.put('/:id', authenticateToken, updateInvoice);

// Delete invoice
router.delete('/:id', authenticateToken, deleteInvoice);

module.exports = router;
