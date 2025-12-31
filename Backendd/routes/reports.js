const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');

const {
  getDashboardStats,
  getRevenueReport,
  getClientReport,
  getInvoiceReport
} = require('../controllers/reportController');

// Dashboard stats
router.get('/dashboard', authenticateToken, getDashboardStats);

// Revenue report (FROM INVOICES)
router.get('/revenue', authenticateToken, getRevenueReport);

// Client-wise report
router.get('/clients', authenticateToken, getClientReport);

// Invoice report (with optional status filter)
router.get('/invoices', authenticateToken, getInvoiceReport);

module.exports = router;
