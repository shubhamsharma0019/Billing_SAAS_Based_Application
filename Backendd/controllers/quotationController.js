const pool = require('../config/database');
const { generateQuotationNumber } = require('../utils/helpers');

const getAllQuotations = async (req, res) => {
  const { search } = req.query;
  try {
    let query = `
      SELECT q.*, c.client_name, c.company_name 
      FROM quotations q 
      LEFT JOIN clients c ON q.client_id = c.id`;
    
    let params = [];
    let whereClause = [];

    // If not super admin, filter by user_id
    if (req.user.role !== 'admin') {
      whereClause.push('q.user_id = $' + (params.length + 1));
      params.push(req.user.id);
    }

    if (search) {
      whereClause.push('(LOWER(c.client_name) LIKE $' + (params.length + 1) + ' OR LOWER(c.company_name) LIKE $' + (params.length + 1) + ')');
      params.push(`%${search.toLowerCase()}%`);
    }

    if (whereClause.length > 0) {
      query += ' WHERE ' + whereClause.join(' AND ');
    }

    query += ` ORDER BY q.created_at DESC`;

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Get quotations error:', error);
    res.status(500).json({ error: 'Error fetching quotations' });
  }
};


const getQuotationById = async (req, res) => {
  try {
    let query = `SELECT q.*, c.client_name, c.company_name, c.email, c.phone, c.address 
       FROM quotations q 
       LEFT JOIN clients c ON q.client_id = c.id 
       WHERE q.id = $1`;
    
    let params = [req.params.id];

    // If not super admin, filter by user_id
    if (req.user.role !== 'admin') {
      query += ` AND q.user_id = $2`;
      params.push(req.user.id);
    }

    const quotation = await pool.query(query, params);

    if (quotation.rows.length === 0) {
      return res.status(404).json({ error: 'Quotation not found' });
    }

    const items = await pool.query(
      'SELECT * FROM quotation_items WHERE quotation_id = $1',
      [req.params.id]
    );

    res.json({
      quotation: quotation.rows[0],
      items: items.rows
    });
  } catch (error) {
    console.error('Get quotation error:', error);
    res.status(500).json({ error: 'Error fetching quotation' });
  }
};

const createQuotation = async (req, res) => {
  const {
    client_id,
    quotation_date,
    project_name,
    expiry_date,
    items,
    tax_percent,
    discount,
    notes
  } = req.body;

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Calculate totals
    let subtotal = 0;
    items.forEach(item => {
      subtotal += parseFloat(item.amount);
    });

    const tax_amount = (subtotal * parseFloat(tax_percent || 0)) / 100;
    const total_amount = subtotal + tax_amount - parseFloat(discount || 0);

    // Generate quotation number
    const quotation_number = generateQuotationNumber();

    // Insert quotation
    const quotationResult = await client.query(
      `INSERT INTO quotations 
       (user_id, client_id, quotation_number, project_name, quotation_date, expiry_date, 
        subtotal, tax_percent, tax_amount, discount, total_amount, notes) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING *`,
      [
        req.user.id,
        client_id,
        quotation_number,
        project_name,
        quotation_date,
        expiry_date,
        subtotal,
        tax_percent || 0,
        tax_amount,
        discount || 0,
        total_amount,
        notes
      ]
    );

    const quotation_id = quotationResult.rows[0].id;

    // Insert quotation items
    for (const item of items) {
      await client.query(
        `INSERT INTO quotation_items 
         (quotation_id, service_name, description, hours, rate, amount) 
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          quotation_id,
          item.service_name,
          item.description,
          item.hours,
          item.rate,
          item.amount
        ]
      );
    }

    await client.query('COMMIT');

    res.status(201).json({
      message: 'Quotation created successfully',
      quotation: quotationResult.rows[0]
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Create quotation error:', error);
    res.status(500).json({ error: 'Error creating quotation' });
  } finally {
    client.release();
  }
};

const updateQuotation = async (req, res) => {
  const { client_name, quotation_date, expiry_date, total_amount, status } = req.body;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    let query = `UPDATE quotations
       SET quotation_date = $1,
           expiry_date = $2,
           total_amount = $3,
           status = $4,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $5`;
    
    let params = [
      quotation_date,
      expiry_date,
      total_amount,
      status,
      req.params.id,
    ];

    // If not super admin, filter by user_id
    if (req.user.role !== 'admin') {
      query += ` AND user_id = $6`;
      params.push(req.user.id);
    }

    query += ` RETURNING *`;

    const quotationResult = await client.query(query, params);

    if (quotationResult.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Quotation not found' });
    }

    if (client_name) {
      await client.query(
        `UPDATE clients
         SET client_name = $1
         WHERE id = (SELECT client_id FROM quotations WHERE id = $2)`,
        [client_name, req.params.id]
      );
    }

    await client.query('COMMIT');

    res.json({
      message: 'Quotation updated successfully',
      quotation: quotationResult.rows[0]
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Update quotation error:', error);
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
};



const deleteQuotation = async (req, res) => {
  try {
    let query = 'DELETE FROM quotations WHERE id = $1';
    let params = [req.params.id];

    // If not super admin, filter by user_id
    if (req.user.role !== 'admin') {
      query += ' AND user_id = $2';
      params.push(req.user.id);
    }

    query += ' RETURNING *';

    const result = await pool.query(query, params);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Quotation not found' });
    }

    res.json({ message: 'Quotation deleted successfully' });
  } catch (error) {
    console.error('Delete quotation error:', error);
    res.status(500).json({ error: 'Error deleting quotation' });
  }
};

module.exports = {
  getAllQuotations,
  getQuotationById,
  createQuotation,
  updateQuotation,
  deleteQuotation
};