const express = require('express');
const router = express.Router();
const FeedbackModel = require('../models/mysql/feedback');
const Student = require('../models/Student');
const EmailService = require('../services/emailService');

/**
 * POST /api/feedback
 * Submit performance feedback for a student. Auto-sends email.
 */
router.post('/', async (req, res) => {
  try {
    const { studentId, adminName, feedbackText } = req.body;

    if (!studentId || !feedbackText) {
      return res.status(400).json({ error: 'studentId and feedbackText are required' });
    }

    // Get student details from MongoDB
    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    // Save feedback to MySQL
    const result = await FeedbackModel.create({
      studentId: student._id.toString(),
      rollNumber: student.rollNumber,
      studentName: student.name,
      studentEmail: student.email,
      adminName: adminName || 'Admin',
      feedbackText,
    });

    const feedbackId = result.insertId;

    // Send email notification
    const emailResult = await EmailService.sendFeedbackEmail(
      student.email,
      student.name,
      feedbackText,
      adminName || 'Admin',
      new Date()
    );

    if (emailResult.sent) {
      await FeedbackModel.markEmailSent(feedbackId);
    }

    return res.status(201).json({
      success: true,
      feedbackId,
      emailSent: emailResult.sent,
      emailNote: emailResult.reason || null,
    });
  } catch (err) {
    console.error('Submit feedback error:', err);
    return res.status(500).json({ error: 'Failed to submit feedback' });
  }
});

/**
 * GET /api/feedback
 * Get all feedback (admin view).
 */
router.get('/', async (req, res) => {
  try {
    const feedback = await FeedbackModel.getAll();
    return res.json(feedback);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch feedback' });
  }
});

/**
 * GET /api/feedback/:studentId
 * Get feedback for a specific student.
 */
router.get('/:studentId', async (req, res) => {
  try {
    const feedback = await FeedbackModel.getByStudent(req.params.studentId);
    return res.json(feedback);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch student feedback' });
  }
});

module.exports = router;
