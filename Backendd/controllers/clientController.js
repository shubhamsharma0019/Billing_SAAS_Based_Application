const pool = require('../config/database');
const { generateClientId } = require('../utils/helpers');

// =====================
// GET ALL CLIENTS
// =====================
const getAllClients = async (req, res) => {
  const search = req.query.search || '';

  try {
    let query = `SELECT * FROM clients WHERE client_name ILIKE $1`;
    let params = [`%${search}%`];

    // If not super admin, filter by user_id
    if (req.user.role !== 'admin') {
      query += ` AND user_id = $2`;
      params.push(req.user.id);
    }

    query += ` ORDER BY created_at DESC`;

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Get clients error:', error);
    res.status(500).json({ error: 'Error fetching clients' });
  }
};

// =====================
// GET CLIENT BY ID
// =====================
const getClientById = async (req, res) => {
  try {
    let query = 'SELECT * FROM clients WHERE id = $1';
    let params = [req.params.id];

    // If not super admin, filter by user_id
    if (req.user.role !== 'admin') {
      query += ' AND user_id = $2';
      params.push(req.user.id);
    }

    const result = await pool.query(query, params);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Client not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get client error:', error);
    res.status(500).json({ error: 'Error fetching client' });
  }
};

// =====================
// GET CLIENT BY CLIENT_ID (Unique ID)
// =====================
const getClientByClientId = async (req, res) => {
  try {
    let query = 'SELECT * FROM clients WHERE client_id = $1';
    let params = [req.params.clientId];

    // If not super admin, filter by user_id
    if (req.user.role !== 'admin') {
      query += ' AND user_id = $2';
      params.push(req.user.id);
    }

    const result = await pool.query(query, params);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Client not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get client by client_id error:', error);
    res.status(500).json({ error: 'Error fetching client' });
  }
};

// =====================
// CREATE CLIENT
// =====================
const createClient = async (req, res) => {
  const { client_name, company_name, email, phone, address, gst_number } = req.body;
  const user_id = req.user.id;

  try {
    // Validate user exists
    const userCheck = await pool.query('SELECT id FROM users WHERE id = $1', [user_id]);
    if (userCheck.rows.length === 0) {
      return res.status(400).json({ error: 'User does not exist' });
    }

    // Generate unique client ID
    const client_id = generateClientId();

    const result = await pool.query(
      `INSERT INTO clients (user_id, client_id, client_name, company_name, email, phone, address, gst_number) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [user_id, client_id, client_name, company_name, email, phone, address, gst_number]
    );

    res.status(201).json({
      message: 'Client created successfully',
      client: result.rows[0]
    });
  } catch (error) {
    console.error('Create client error:', error);
    res.status(500).json({ error: 'Error creating client' });
  }
};

// =====================
// UPDATE CLIENT
// =====================
const updateClient = async (req, res) => {
  const { client_name, company_name, email, phone, address, gst_number, status } = req.body;

  try {
    let query = `UPDATE clients 
       SET client_name = $1, company_name = $2, email = $3, phone = $4, 
           address = $5, gst_number = $6, status = $7, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $8`;
    
    let params = [client_name, company_name, email, phone, address, gst_number, status, req.params.id];

    // If not super admin, filter by user_id
    if (req.user.role !== 'admin') {
      query += ' AND user_id = $9';
      params.push(req.user.id);
    }

    query += ' RETURNING *';

    const result = await pool.query(query, params);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Client not found' });
    }

    res.json({
      message: 'Client updated successfully',
      client: result.rows[0]
    });
  } catch (error) {
    console.error('Update client error:', error);
    res.status(500).json({ error: 'Error updating client' });
  }
};

// =====================
// DELETE CLIENT
// =====================
const deleteClient = async (req, res) => {
  try {
    let query = 'DELETE FROM clients WHERE id = $1';
    let params = [req.params.id];

    // If not super admin, filter by user_id
    if (req.user.role !== 'admin') {
      query += ' AND user_id = $2';
      params.push(req.user.id);
    }

    query += ' RETURNING *';

    const result = await pool.query(query, params);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Client not found' });
    }

    res.json({ message: 'Client deleted successfully' });
  } catch (error) {
    console.error('Delete client error:', error);
    res.status(500).json({ error: 'Error deleting client' });
  }
};

module.exports = {
  getAllClients,
  getClientById,
  getClientByClientId,
  createClient,
  updateClient,
  deleteClient,
};