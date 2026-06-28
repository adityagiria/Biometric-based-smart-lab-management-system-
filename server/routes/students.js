const express = require('express');
const router = express.Router();
const Student = require('../models/Student');
const { verifyAdminPassword } = require('../middleware/adminAuth');

/**
 * GET /api/students
 * List all registered students.
 */
router.get('/', async (req, res) => {
  try {
    const { search } = req.query;
    let filter = {};
    if (search) {
      filter = {
        $or: [
          { name: { $regex: search, $options: 'i' } },
          { rollNumber: { $regex: search, $options: 'i' } },
        ],
      };
    }
    const students = await Student.find(filter).sort({ registeredAt: -1 });
    return res.json(students);
  } catch (err) {
    console.error('Get students error:', err);
    return res.status(500).json({ error: 'Failed to fetch students' });
  }
});

/**
 * GET /api/students/:id
 * Get a single student by MongoDB _id.
 */
router.get('/:id', async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) return res.status(404).json({ error: 'Student not found' });
    return res.json(student);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch student' });
  }
});

/**
 * POST /api/students
 * Register a new student. Requires admin password.
 */
router.post('/', verifyAdminPassword, async (req, res) => {
  try {
    const { name, rollNumber, email, biometricId } = req.body;

    if (!name || !rollNumber || !email || !biometricId) {
      return res.status(400).json({ error: 'name, rollNumber, email, and biometricId are all required' });
    }

    // Check duplicates
    const existingRoll = await Student.findOne({ rollNumber });
    if (existingRoll) {
      return res.status(409).json({ error: `Roll number ${rollNumber} already registered` });
    }
    const existingBio = await Student.findOne({ biometricId });
    if (existingBio) {
      return res.status(409).json({ error: 'This biometric ID is already registered' });
    }

    const student = await Student.create({ name, rollNumber, email, biometricId });
    return res.status(201).json({ success: true, student });
  } catch (err) {
    console.error('Register student error:', err);
    return res.status(500).json({ error: 'Failed to register student' });
  }
});

/**
 * PUT /api/students/:id
 * Update student profile (email, name).
 */
router.put('/:id', async (req, res) => {
  try {
    const { name, email } = req.body;
    const student = await Student.findByIdAndUpdate(
      req.params.id,
      { name, email },
      { new: true }
    );
    if (!student) return res.status(404).json({ error: 'Student not found' });
    return res.json({ success: true, student });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update student' });
  }
});

module.exports = router;
