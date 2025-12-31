const pool = require('../config/database');
const bcrypt = require('bcryptjs');

const getProfile = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, name, email, phone FROM users WHERE id = $1',
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Error fetching profile' });
  }
};

const updateProfile = async (req, res) => {
  const { name, phone } = req.body;

  try {
    const result = await pool.query(
      `UPDATE users 
       SET name = $1, phone = $2, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $3 RETURNING id, name, email, phone`,
      [name, phone, req.user.id]
    );

    res.json({
      message: 'Profile updated successfully',
      user: result.rows[0]
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Error updating profile' });
  }
};

const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  try {
    // Get current user
    const user = await pool.query(
      'SELECT password FROM users WHERE id = $1',
      [req.user.id]
    );

    // Verify current password
    const isValid = await bcrypt.compare(currentPassword, user.rows[0].password);
    
    if (!isValid) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password
    await pool.query(
      'UPDATE users SET password = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [hashedPassword, req.user.id]
    );

    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ error: 'Error changing password' });
  }
};

const getCompanySettings = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM company_settings WHERE user_id = $1',
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.json({});
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get company settings error:', error);
    res.status(500).json({ error: 'Error fetching company settings' });
  }
};

const updateCompanySettings = async (req, res) => {
  const {
    company_name,
    company_address,
    gst_number,
    pan_number,
    contact_email,
    contact_phone
  } = req.body;

  try {
    // Check if settings exist
    const existing = await pool.query(
      'SELECT id FROM company_settings WHERE user_id = $1',
      [req.user.id]
    );

    let result;

    if (existing.rows.length === 0) {
      // Insert new settings
      result = await pool.query(
        `INSERT INTO company_settings 
         (user_id, company_name, company_address, gst_number, pan_number, contact_email, contact_phone) 
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
        [req.user.id, company_name, company_address, gst_number, pan_number, contact_email, contact_phone]
      );
    } else {
      // Update existing settings
      result = await pool.query(
        `UPDATE company_settings 
         SET company_name = $1, company_address = $2, gst_number = $3, 
             pan_number = $4, contact_email = $5, contact_phone = $6, 
             updated_at = CURRENT_TIMESTAMP 
         WHERE user_id = $7 RETURNING *`,
        [company_name, company_address, gst_number, pan_number, contact_email, contact_phone, req.user.id]
      );
    }

    res.json({
      message: 'Company settings updated successfully',
      settings: result.rows[0]
    });
  } catch (error) {
    console.error('Update company settings error:', error);
    res.status(500).json({ error: 'Error updating company settings' });
  }
};

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
  getCompanySettings,
  updateCompanySettings
};
