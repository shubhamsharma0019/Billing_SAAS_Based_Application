const pool = require('../config/database');


const getDashboardStats = async (req, res) => {
   
    
  const userId = req.user.id;
  const userRole = req.user.role;

  try {
    let totalClientsQuery, pendingQuotesQuery, unpaidInvoicesQuery, paidInvoicesQuery;
    let params = [];

    if (userRole === 'admin') {
      // Super Admin sees ALL data
      totalClientsQuery = 'SELECT COUNT(*) FROM clients';
      pendingQuotesQuery = "SELECT COUNT(*) FROM quotations WHERE LOWER(status) = 'pending'";
      unpaidInvoicesQuery = `SELECT COUNT(*) FROM invoices WHERE LOWER(status) IN ('unpaid', 'partially paid')`;
      paidInvoicesQuery = "SELECT COUNT(*) FROM invoices WHERE LOWER(status) = 'paid'";
    } else {
      // Regular users see only their data
      totalClientsQuery = 'SELECT COUNT(*) FROM clients WHERE user_id = $1';
      pendingQuotesQuery = "SELECT COUNT(*) FROM quotations WHERE user_id = $1 AND LOWER(status) = 'pending'";
      unpaidInvoicesQuery = `SELECT COUNT(*) FROM invoices WHERE user_id = $1 AND LOWER(status) IN ('unpaid', 'partially paid')`;
      paidInvoicesQuery = "SELECT COUNT(*) FROM invoices WHERE user_id = $1 AND LOWER(status) = 'paid'";
      params = [userId];
    }

    const totalClientsResult = await pool.query(totalClientsQuery, params);
    const pendingQuotesResult = await pool.query(pendingQuotesQuery, params);
    const unpaidInvoicesResult = await pool.query(unpaidInvoicesQuery, params);
    const paidInvoicesResult = await pool.query(paidInvoicesQuery, params);

    res.json({
      totalClients: Number(totalClientsResult.rows[0].count),
      pendingQuotes: Number(pendingQuotesResult.rows[0].count),
      unpaidInvoices: Number(unpaidInvoicesResult.rows[0].count),
      paidInvoices: Number(paidInvoicesResult.rows[0].count),
    });

  } catch (err) {
    console.error('Dashboard stats error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = { getDashboardStats };