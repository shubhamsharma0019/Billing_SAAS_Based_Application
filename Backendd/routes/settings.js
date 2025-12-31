const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const {
  getProfile,
  updateProfile,
  changePassword,
  getCompanySettings,
  updateCompanySettings
} = require('../controllers/settingsController');

router.get('/profile', authenticateToken, getProfile);
router.put('/profile', authenticateToken, updateProfile);
router.post('/change-password', authenticateToken, changePassword);
router.get('/company', authenticateToken, getCompanySettings);
router.put('/company', authenticateToken, updateCompanySettings);

module.exports = router;