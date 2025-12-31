 const express = require('express');
const router = express.Router();
const { signup, login,resetPassword } = require('../controllers/authController');
const { authenticateToken } = require('../middleware/auth');
router.post('/signup', signup);
router.post('/login', login);
router.post('/reset-password', authenticateToken, resetPassword);

module.exports = router;