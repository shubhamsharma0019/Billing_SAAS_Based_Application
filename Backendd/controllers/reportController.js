const pool = require('../config/database');

/* ================= DASHBOARD STATS ================= */
const getDashboardStats = async (req, res) => {
  try {
    let whereClause = req.user.role === 'admin' ? '' : 'WHERE user_id = $1';
    let params = req.user.role === 'admin' ? [] : [req.user.id];

    const stats = await pool.query(
      `
      SELECT 
        (SELECT COUNT(*) FROM clients ${whereClause}) AS total_clients,
        (SELECT COUNT(*) FROM quotations ${whereClause} ${whereClause ? 'AND' : 'WHERE'} status = 'Pending') AS pending_quotes,
        (SELECT COUNT(*) FROM invoices ${whereClause} ${whereClause ? 'AND' : 'WHERE'} status = 'Unpaid') AS unpaid_invoices,
        (SELECT COUNT(*) FROM invoices ${whereClause} ${whereClause ? 'AND' : 'WHERE'} status = 'Paid') AS paid_invoices
      `,
      params
    );

    res.json(stats.rows[0]);
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ error: 'Dashboard stats error' });
  }
};

/* ================= REVENUE REPORT ================= */
const getRevenueReport = async (req, res) => {
  try {
    let whereClause = req.user.role === 'admin' ? '' : 'WHERE user_id = $1';
    let params = req.user.role === 'admin' ? [] : [req.user.id];

    const monthly = await pool.query(
      `
      SELECT 
        DATE_TRUNC('month', invoice_date) AS month_start,
        TO_CHAR(DATE_TRUNC('month', invoice_date), 'Mon YYYY') AS month,
        COALESCE(SUM(paid_amount), 0) AS paid_revenue
      FROM invoices
      ${whereClause}
      GROUP BY month_start
      ORDER BY month_start
      `,
      params
    );

    const summary = await pool.query(
      `
      SELECT
        COALESCE(SUM(total_amount), 0) AS total_billed,
        COALESCE(SUM(paid_amount), 0) AS total_collected,
        COALESCE(SUM(balance_amount), 0) AS total_outstanding
      FROM invoices
      ${whereClause}
      `,
      params
    );

    res.json({
      monthly: monthly.rows,
      summary: summary.rows[0]
    });

  } catch (err) {
    console.error('Revenue report SQL error:', err);
    res.status(500).json({ error: 'Revenue report error' });
  }
};

/* ================= CLIENT REPORT ================= */
const getClientReport = async (req, res) => {
  try {
    let whereClause = req.user.role === 'admin' ? '' : 'WHERE c.user_id = $1';
    let params = req.user.role === 'admin' ? [] : [req.user.id];

    const result = await pool.query(
      `
      SELECT 
        c.client_name,
        c.company_name,
        COUNT(i.id) AS total_invoices,
        COALESCE(SUM(i.total_amount), 0) AS total_billed,
        COALESCE(SUM(i.paid_amount), 0) AS total_paid,
        COALESCE(SUM(i.balance_amount), 0) AS outstanding
      FROM clients c
      LEFT JOIN invoices i ON c.id = i.client_id
      ${whereClause}
      GROUP BY c.id
      ORDER BY total_billed DESC
      `,
      params
    );

    res.json(result.rows);
  } catch (err) {
    console.error('Client report error:', err);
    res.status(500).json({ error: 'Client report error' });
  }
};

/* ================= INVOICE REPORT (FIXED) ================= */
const getInvoiceReport = async (req, res) => {
  const { status } = req.query;

  try {
    let query = `
      SELECT 
        i.invoice_number,
        c.client_name,
        i.billing_type,
        i.invoice_date,
        i.total_amount,
        i.paid_amount,
        i.balance_amount,
        i.status
      FROM invoices i
      LEFT JOIN clients c ON i.client_id = c.id`;

    let whereClause = [];
    let params = [];

    // If not super admin, filter by user_id
    if (req.user.role !== 'admin') {
      whereClause.push('i.user_id = $' + (params.length + 1));
      params.push(req.user.id);
    }

    if (status) {
      whereClause.push('i.status ILIKE $' + (params.length + 1));
      params.push(status);
    }

    if (whereClause.length > 0) {
      query += ' WHERE ' + whereClause.join(' AND ');
    }

    query += ` ORDER BY i.invoice_date DESC`;

    const result = await pool.query(query, params);
    res.json(result.rows);

  } catch (err) {
    console.error('Invoice report error:', err);
    res.status(500).json({ error: 'Invoice report error' });
  }
};

module.exports = {
  getDashboardStats,
  getRevenueReport,
  getClientReport,
  getInvoiceReport
};