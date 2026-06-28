const express = require('express');
const router = express.Router();
const Workstations = require('../models/mysql/workstations');

/**
 * GET /api/workstations
 * Returns all workstations with current status.
 */
router.get('/', async (req, res) => {
  try {
    const workstations = await Workstations.getAll();
    return res.json(workstations);
  } catch (err) {
    console.error('Get workstations error:', err);
    return res.status(500).json({ error: 'Failed to fetch workstations' });
  }
});

module.exports = router;
