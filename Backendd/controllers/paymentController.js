const pool = require("../config/database");

// =====================
// ADD PAYMENT
// =====================
const addPayment = async (req, res) => {
  const {
    invoice_id,
    payment_date,
    payment_method,
    reference_number,
    amount,
  } = req.body;

  if (!invoice_id || !amount || amount <= 0) {
    return res.status(400).json({ error: "Invalid invoice or amount" });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    let query = "SELECT total_amount, paid_amount, user_id FROM invoices WHERE id = $1";
    let params = [invoice_id];

    // If not super admin, verify ownership
    if (req.user.role !== 'admin') {
      query += " AND user_id = $2";
      params.push(req.user.id);
    }

    const invoiceRes = await client.query(query, params);

    if (invoiceRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Invoice not found or unauthorized" });
    }

    await client.query(
      `INSERT INTO payment_history 
       (invoice_id, payment_date, payment_method, reference_number, amount)
       VALUES ($1,$2,$3,$4,$5)`,
      [invoice_id, payment_date, payment_method, reference_number, amount]
    );

    const total_amount = Number(invoiceRes.rows[0].total_amount);
    const paid_amount =
      Number(invoiceRes.rows[0].paid_amount) + Number(amount);
    const balance_amount = total_amount - paid_amount;

    let status = "Unpaid";
    if (balance_amount === 0) status = "Paid";
    else if (paid_amount > 0) status = "Partially Paid";

    await client.query(
      `UPDATE invoices
       SET paid_amount = $1,
           balance_amount = $2,
           status = $3,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $4`,
      [paid_amount, balance_amount, status, invoice_id]
    );

    await client.query("COMMIT");
    res.status(201).json({ message: "Payment added successfully" });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Add payment error:", error);
    res.status(500).json({ error: "Error adding payment" });
  } finally {
    client.release();
  }
};

// =====================
// GET PAYMENT HISTORY (FILTERED)
// =====================
const getPaymentHistory = async (req, res) => {
  try {
    const { invoice_number } = req.query;

    let query = `
      SELECT
        ph.id,
        ph.payment_date,
        ph.payment_method,
        ph.reference_number,
        ph.amount,
        i.invoice_number,
        c.client_name
      FROM payment_history ph
      JOIN invoices i ON ph.invoice_id = i.id
      JOIN clients c ON i.client_id = c.id`;

    let whereClause = [];
    let params = [];

    // If not super admin, filter by user_id
    if (req.user.role !== 'admin') {
      whereClause.push('i.user_id = $' + (params.length + 1));
      params.push(req.user.id);
    }

    if (invoice_number) {
      whereClause.push('TRIM(i.invoice_number) = $' + (params.length + 1));
      params.push(invoice_number.trim());
    }

    if (whereClause.length > 0) {
      query += ' WHERE ' + whereClause.join(' AND ');
    }

    query += ` ORDER BY ph.payment_date DESC`;

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error("Get payment history error:", error);
    res.status(500).json({ error: "Error fetching payment history" });
  }
};

// =====================
// DELETE PAYMENT
// =====================
const deletePayment = async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const paymentRes = await client.query(
      "SELECT * FROM payment_history WHERE id = $1",
      [req.params.id]
    );

    if (paymentRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Payment not found" });
    }

    const { invoice_id, amount } = paymentRes.rows[0];

    let query = "SELECT total_amount, paid_amount, user_id FROM invoices WHERE id = $1";
    let params = [invoice_id];

    // If not super admin, verify ownership
    if (req.user.role !== 'admin') {
      query += " AND user_id = $2";
      params.push(req.user.id);
    }

    const invoiceRes = await client.query(query, params);

    if (invoiceRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(403).json({ error: "Unauthorized" });
    }

    await client.query("DELETE FROM payment_history WHERE id = $1", [
      req.params.id,
    ]);

    const total_amount = Number(invoiceRes.rows[0].total_amount);
    const paid_amount =
      Number(invoiceRes.rows[0].paid_amount) - Number(amount);
    const balance_amount = total_amount - paid_amount;

    let status = "Unpaid";
    if (balance_amount === 0) status = "Paid";
    else if (paid_amount > 0) status = "Partially Paid";

    await client.query(
      `UPDATE invoices
       SET paid_amount = $1,
           balance_amount = $2,
           status = $3,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $4`,
      [paid_amount, balance_amount, status, invoice_id]
    );

    await client.query("COMMIT");
    res.json({ message: "Payment deleted successfully" });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Delete payment error:", error);
    res.status(500).json({ error: "Error deleting payment" });
  } finally {
    client.release();
  }
};

module.exports = {
  addPayment,
  getPaymentHistory,
  deletePayment,
};