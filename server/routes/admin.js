const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { mysqlPool } = require('../config/db');

/**
 * POST /api/admin/verify-password
 * Verifies the admin password. Used by the Gate Display enrollment screen.
 */
router.post('/verify-password', async (req, res) => {
  try {
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({ error: 'Password is required' });
    }

    const [rows] = await mysqlPool.query(
      "SELECT config_value FROM admin_config WHERE config_key = 'admin_password_hash'"
    );

    if (!rows.length) {
      return res.status(500).json({ error: 'Admin password not configured' });
    }

    const isMatch = await bcrypt.compare(password, rows[0].config_value);

    if (!isMatch) {
      return res.status(403).json({ success: false, error: 'Invalid password' });
    }

    return res.json({ success: true });
  } catch (err) {
    console.error('Admin verify error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
