const bcrypt = require('bcryptjs');
const { mysqlPool } = require('../config/db');

/**
 * Middleware to verify admin password from the request body.
 * Used to protect student registration endpoints.
 */
async function verifyAdminPassword(req, res, next) {
  const { adminPassword } = req.body;

  if (!adminPassword) {
    return res.status(401).json({ error: 'Admin password is required' });
  }

  try {
    const [rows] = await mysqlPool.query(
      "SELECT config_value FROM admin_config WHERE config_key = 'admin_password_hash'"
    );

    if (!rows.length) {
      return res.status(500).json({ error: 'Admin password not configured on server' });
    }

    const storedHash = rows[0].config_value;
    const isMatch = await bcrypt.compare(adminPassword, storedHash);

    if (!isMatch) {
      return res.status(403).json({ error: 'Invalid admin password' });
    }

    next();
  } catch (err) {
    console.error('Admin auth error:', err.message);
    return res.status(500).json({ error: 'Server error during authentication' });
  }
}

module.exports = { verifyAdminPassword };
