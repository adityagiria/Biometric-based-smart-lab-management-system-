const express = require('express');
const router = express.Router();
const AttendanceLogs = require('../models/mysql/attendanceLogs');

/**
 * GET /api/attendance
 * Get attendance logs with optional filters.
 * Query params: rollNumber, dateFrom, dateTo, studentId, limit
 */
router.get('/', async (req, res) => {
  try {
    const logs = await AttendanceLogs.getAll(req.query);
    return res.json(logs);
  } catch (err) {
    console.error('Get attendance error:', err);
    return res.status(500).json({ error: 'Failed to fetch attendance logs' });
  }
});

/**
 * GET /api/attendance/present
 * Get currently present students (logged in today, not yet logged out).
 */
router.get('/present', async (req, res) => {
  try {
    const present = await AttendanceLogs.getCurrentlyPresent();
    return res.json(present);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch present students' });
  }
});

/**
 * GET /api/attendance/student/:studentId
 * Get attendance history for a specific student.
 */
router.get('/student/:studentId', async (req, res) => {
  try {
    const logs = await AttendanceLogs.getByStudent(req.params.studentId);
    return res.json(logs);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch student attendance' });
  }
});

module.exports = router;
