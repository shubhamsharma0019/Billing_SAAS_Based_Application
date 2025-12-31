const pool = require("../config/database");
const { generateInvoiceNumber } = require("../utils/helpers");

// =====================
// GET ALL INVOICES
// =====================
const getAllInvoices = async (req, res) => {
  try {
    let query = `SELECT i.*, c.client_name, c.company_name
       FROM invoices i
       LEFT JOIN clients c ON i.client_id = c.id`;
    
    let params = [];

    // If not super admin, filter by user_id
    if (req.user.role !== 'admin') {
      query += ` WHERE i.user_id = $1`;
      params.push(req.user.id);
    }

    query += ` ORDER BY i.created_at DESC`;

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error("Get invoices error:", error);
    res.status(500).json({ error: "Error fetching invoices" });
  }
};

// =====================
// GET INVOICE BY ID
// =====================
const getInvoiceById = async (req, res) => {
  try {
    let query = `SELECT i.*, c.client_name, c.company_name, c.email, c.phone, c.address, c.gst_number
       FROM invoices i
       LEFT JOIN clients c ON i.client_id = c.id
       WHERE i.id = $1`;
    
    let params = [req.params.id];

    // If not super admin, filter by user_id
    if (req.user.role !== 'admin') {
      query += ` AND i.user_id = $2`;
      params.push(req.user.id);
    }

    const invoice = await pool.query(query, params);

    if (invoice.rows.length === 0) {
      return res.status(404).json({ error: "Invoice not found" });
    }

    const items = await pool.query(
      "SELECT * FROM invoice_items WHERE invoice_id = $1",
      [req.params.id]
    );

    const payments = await pool.query(
      "SELECT * FROM payment_history WHERE invoice_id = $1 ORDER BY payment_date DESC",
      [req.params.id]
    );

    res.json({
      ...invoice.rows[0],
      items: items.rows,
      payments: payments.rows,
    });
  } catch (error) {
    console.error("Get invoice error:", error);
    res.status(500).json({ error: "Error fetching invoice" });
  }
};

// =====================
// CREATE INVOICE
// =====================
const createInvoice = async (req, res) => {
  const {
    client_id,
    billing_type,
    invoice_date,
    due_date,
    items,
    tax_percent,
    discount,
    notes,
  } = req.body;

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    let subtotal = 0;
    items.forEach((item) => {
      subtotal += Number(item.amount);
    });

    const tax_amount = (subtotal * Number(tax_percent || 0)) / 100;
    const total_amount = subtotal + tax_amount - Number(discount || 0);
    const invoice_number = generateInvoiceNumber();

    const invoiceResult = await client.query(
      `INSERT INTO invoices
       (user_id, client_id, invoice_number, billing_type, invoice_date, due_date,
        subtotal, tax_percent, tax_amount, discount, total_amount, balance_amount, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
       RETURNING *`,
      [
        req.user.id,
        client_id,
        invoice_number,
        billing_type,
        invoice_date,
        due_date,
        subtotal,
        tax_percent || 0,
        tax_amount,
        discount || 0,
        total_amount,
        total_amount,
        notes,
      ]
    );

    const invoice_id = invoiceResult.rows[0].id;

    for (const item of items) {
      await client.query(
        `INSERT INTO invoice_items
         (invoice_id, description, hours, rate, amount)
         VALUES ($1,$2,$3,$4,$5)`,
        [invoice_id, item.description, item.hours, item.rate, item.amount]
      );
    }

    await client.query("COMMIT");
    res.status(201).json(invoiceResult.rows[0]);
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Create invoice error:", error);
    res.status(500).json({ error: "Error creating invoice" });
  } finally {
    client.release();
  }
};

// =====================
// UPDATE INVOICE
// =====================
const updateInvoice = async (req, res) => {
  try {
    let query = `UPDATE invoices
       SET invoice_date = $1,
           due_date = $2,
           total_amount = $3,
           paid_amount = $4,
           balance_amount = ($3::numeric - $4::numeric),
           status = $5,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $6`;
    
    let params = [
      req.body.invoice_date,
      req.body.due_date,
      req.body.total_amount,
      req.body.amount_paid,
      req.body.status,
      req.params.id,
    ];

    // If not super admin, filter by user_id
    if (req.user.role !== 'admin') {
      query += ` AND user_id = $7`;
      params.push(req.user.id);
    }

    query += ` RETURNING *`;

    const result = await pool.query(query, params);

    if (!result.rows.length) {
      return res.status(404).json({ error: "Invoice not found" });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error("Update invoice error:", error);
    res.status(500).json({ error: "Error updating invoice" });
  }
};

// =====================
// DELETE INVOICE
// =====================
const deleteInvoice = async (req, res) => {
  try {
    let query = "DELETE FROM invoices WHERE id = $1";
    let params = [req.params.id];

    // If not super admin, filter by user_id
    if (req.user.role !== 'admin') {
      query += " AND user_id = $2";
      params.push(req.user.id);
    }

    query += " RETURNING *";

    const result = await pool.query(query, params);

    if (!result.rows.length) {
      return res.status(404).json({ error: "Invoice not found" });
    }

    res.json({ message: "Invoice deleted" });
  } catch (error) {
    console.error("Delete invoice error:", error);
    res.status(500).json({ error: "Error deleting invoice" });
  }
};

// =====================
// GET INVOICE BY NUMBER âœ…
// =====================
const getInvoiceByNumber = async (req, res) => {
  const { invoiceNumber } = req.params;

  try {
    let query = `
      SELECT i.*, c.client_name, c.company_name, c.email, c.phone, c.address, c.gst_number
      FROM invoices i
      LEFT JOIN clients c ON i.client_id = c.id
      WHERE TRIM(i.invoice_number) ILIKE $1`;
    
    let params = [invoiceNumber.trim()];

    // If not super admin, filter by user_id
    if (req.user.role !== 'admin') {
      query += ` AND i.user_id = $2`;
      params.push(req.user.id);
    }

    const invoiceResult = await pool.query(query, params);

    if (!invoiceResult.rows.length) {
      return res.status(404).json({ error: "Invoice not found" });
    }

    const invoice = invoiceResult.rows[0];

    const items = await pool.query(
      "SELECT description, hours, rate, amount FROM invoice_items WHERE invoice_id = $1",
      [invoice.id]
    );

    const payments = await pool.query(
      "SELECT * FROM payment_history WHERE invoice_id = $1 ORDER BY payment_date DESC",
      [invoice.id]
    );

    res.json({
      ...invoice,
      items: items.rows,
      payments: payments.rows,
    });
  } catch (error) {
    console.error("Get invoice by number error:", error);
    res.status(500).json({ error: "Server error" });
  }
};

// =====================
// EXPORTS
// =====================
module.exports = {
  getAllInvoices,
  getInvoiceById,
  createInvoice,
  updateInvoice,
  deleteInvoice,
  getInvoiceByNumber,
};