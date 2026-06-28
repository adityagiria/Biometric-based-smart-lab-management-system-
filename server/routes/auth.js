const express = require('express');
const router = express.Router();
const Student = require('../models/Student');
const AllocationEngine = require('../services/allocationEngine');
const EmailService = require('../services/emailService');
const AttendanceLogs = require('../models/mysql/attendanceLogs');

/**
 * POST /api/auth/scan
 * Called by the ESP32 (or scan simulator) with a biometricId.
 * Finds the student, allocates a workstation, logs attendance.
 */
router.post('/scan', async (req, res) => {
  try {
    const { biometricId } = req.body;

    if (!biometricId) {
      return res.status(400).json({ error: 'biometricId is required' });
    }

    // Find student by biometric ID in MongoDB
    const student = await Student.findOne({ biometricId });
    if (!student) {
      return res.status(404).json({ error: 'Fingerprint not recognized. Student not found.' });
    }

    // Allocate a workstation
    const allocation = await AllocationEngine.allocate(student._id.toString(), student.name);

    if (allocation.error) {
      return res.status(503).json({ error: allocation.error });
    }

    const ws = allocation.workstation;

    // Log attendance (only if new allocation, not already-in)
    if (!allocation.alreadyAllocated) {
      await AttendanceLogs.logIn(
        student._id.toString(),
        student.rollNumber,
        student.name,
        ws.id,
        ws.system_number
      );

      // Send allocation email (async, don't block)
      EmailService.sendAllocationEmail(student.email, student.name, ws.system_number).catch(() => {});
    }

    return res.json({
      success: true,
      alreadyPresent: allocation.alreadyAllocated,
      student: {
        id: student._id,
        name: student.name,
        rollNumber: student.rollNumber,
        email: student.email,
      },
      workstation: {
        id: ws.id,
        systemNumber: ws.system_number,
      },
    });
  } catch (err) {
    console.error('Scan error:', err);
    return res.status(500).json({ error: 'Server error during scan' });
  }
});

/**
 * POST /api/auth/logout
 * Logs out a student — frees workstation, records logout time.
 */
router.post('/logout', async (req, res) => {
  try {
    const { studentId } = req.body;

    if (!studentId) {
      return res.status(400).json({ error: 'studentId is required' });
    }

    await AllocationEngine.deallocate(studentId);
    await AttendanceLogs.logOut(studentId);

    return res.json({ success: true, message: 'Logged out successfully' });
  } catch (err) {
    console.error('Logout error:', err);
    return res.status(500).json({ error: 'Server error during logout' });
  }
});

module.exports = router;
