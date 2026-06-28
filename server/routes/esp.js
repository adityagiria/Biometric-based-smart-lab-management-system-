const express = require('express');
const router = express.Router();
const Student = require('../models/Student');
const AllocationEngine = require('../services/allocationEngine');
const EmailService = require('../services/emailService');
const AttendanceLogs = require('../models/mysql/attendanceLogs');

/**
 * In-memory store for pending enrollment sessions.
 * When the web UI starts enrollment, it creates a pending session here.
 * The ESP32 polls this to know when to start capturing a fingerprint.
 * After capture, the ESP32 posts the fingerprintId back here.
 *
 * Structure:
 * {
 *   active: boolean,
 *   name: string,
 *   rollNumber: string,
 *   email: string,
 *   adminPassword: string,
 *   fingerprintId: number | null,   // Set by ESP32 after capture
 *   status: 'waiting' | 'capturing' | 'done' | 'error',
 *   message: string,
 *   createdAt: Date,
 * }
 */
let pendingEnrollment = null;

/**
 * In-memory store for the most recent scan result.
 * The gate display web page polls this to show real-time scan results.
 */
let lastScan = null;

// Auto-expire pending enrollments after 2 minutes
function cleanupPending() {
  if (pendingEnrollment && (Date.now() - pendingEnrollment.createdAt > 120000)) {
    console.log('⏰ Pending enrollment expired');
    pendingEnrollment = null;
  }
}

// ─────────────────────────────────────────
//  SCAN — Fingerprint Authentication
// ─────────────────────────────────────────

/**
 * POST /api/esp/scan
 * Called by ESP32 after sensor matches a fingerprint.
 * Body: { "fingerprintId": 3 }
 * Response: { "ok":1, "name":"Aarav", "roll":"CSE-01", "sys":5 }
 */
router.post('/scan', async (req, res) => {
  try {
    const { fingerprintId } = req.body;

    if (fingerprintId === undefined || fingerprintId === null) {
      return res.status(400).json({ ok: 0, err: 'fingerprintId required' });
    }

    const biometricId = String(fingerprintId);

    // Find student by biometric ID
    const student = await Student.findOne({ biometricId });
    if (!student) {
      return res.status(404).json({ ok: 0, err: 'not_found' });
    }

    // Allocate a workstation
    const allocation = await AllocationEngine.allocate(student._id.toString(), student.name);

    if (allocation.error) {
      return res.status(503).json({ ok: 0, err: 'no_ws' });
    }

    const ws = allocation.workstation;

    // Log attendance (only if new allocation)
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

    // Store last scan for gate display polling
    lastScan = {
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
      alreadyPresent: allocation.alreadyAllocated,
      action: 'login',
      timestamp: Date.now(),
    };

    // Compact response for ESP32
    return res.json({
      ok: 1,
      name: student.name,
      roll: student.rollNumber,
      sys: ws.system_number,
      already: allocation.alreadyAllocated ? 1 : 0,
    });
  } catch (err) {
    console.error('ESP scan error:', err);
    return res.status(500).json({ ok: 0, err: 'server_error' });
  }
});

// ─────────────────────────────────────────
//  LOGOUT — Double-scan to leave
// ─────────────────────────────────────────

/**
 * POST /api/esp/logout
 * Body: { "fingerprintId": 3 }
 * Response: { "ok":1, "name":"Aarav" }
 */
router.post('/logout', async (req, res) => {
  try {
    const { fingerprintId } = req.body;

    if (fingerprintId === undefined || fingerprintId === null) {
      return res.status(400).json({ ok: 0, err: 'fingerprintId required' });
    }

    const biometricId = String(fingerprintId);
    const student = await Student.findOne({ biometricId });
    if (!student) {
      return res.status(404).json({ ok: 0, err: 'not_found' });
    }

    await AllocationEngine.deallocate(student._id.toString());
    await AttendanceLogs.logOut(student._id.toString());

    // Store last scan for gate display polling
    lastScan = {
      student: {
        id: student._id,
        name: student.name,
        rollNumber: student.rollNumber,
      },
      workstation: null,
      alreadyPresent: false,
      action: 'logout',
      timestamp: Date.now(),
    };

    return res.json({ ok: 1, name: student.name });
  } catch (err) {
    console.error('ESP logout error:', err);
    return res.status(500).json({ ok: 0, err: 'server_error' });
  }
});

// ─────────────────────────────────────────
//  NEXT-ID — Get next available sensor slot
// ─────────────────────────────────────────

/**
 * GET /api/esp/next-id
 * Returns the next available fingerprint template ID.
 * Finds the max biometricId in the DB and returns max + 1.
 * Response: { "ok":1, "nextId":7 }
 */
router.get('/next-id', async (req, res) => {
  try {
    const students = await Student.find({}, { biometricId: 1 }).lean();

    let maxId = 0;
    for (const s of students) {
      const num = parseInt(s.biometricId, 10);
      if (!isNaN(num) && num > maxId) maxId = num;
    }

    return res.json({ ok: 1, nextId: maxId + 1 });
  } catch (err) {
    console.error('ESP next-id error:', err);
    return res.status(500).json({ ok: 0, err: 'server_error' });
  }
});

// ─────────────────────────────────────────
//  ENROLLMENT — Web UI ↔ ESP32 bridge
// ─────────────────────────────────────────

/**
 * POST /api/esp/enroll/start
 * Called by the WEB UI when admin starts enrollment.
 * Body: { "name":"Aarav", "rollNumber":"CSE-01", "email":"a@u.edu", "adminPassword":"admin123" }
 * This creates a pending enrollment session that ESP32 polls.
 */
router.post('/enroll/start', async (req, res) => {
  try {
    const { name, rollNumber, email, adminPassword } = req.body;

    if (!name || !rollNumber || !email || !adminPassword) {
      return res.status(400).json({ ok: 0, err: 'All fields required' });
    }

    // Check if roll number already exists
    const existing = await Student.findOne({ rollNumber });
    if (existing) {
      return res.status(409).json({ ok: 0, err: `Roll ${rollNumber} already registered` });
    }

    pendingEnrollment = {
      active: true,
      name,
      rollNumber,
      email,
      adminPassword,
      fingerprintId: null,
      status: 'waiting',   // waiting for ESP32 to start capture
      message: 'Place finger on sensor...',
      createdAt: Date.now(),
    };

    console.log(`📝 Enrollment started for ${name} (${rollNumber})`);
    return res.json({ ok: 1, message: 'Place finger on sensor' });
  } catch (err) {
    console.error('Enroll start error:', err);
    return res.status(500).json({ ok: 0, err: 'server_error' });
  }
});

/**
 * GET /api/esp/enroll/status
 * Polled by both the WEB UI and ESP32 to check enrollment status.
 *
 * For ESP32: Returns { "ok":1, "active":1, "nextId":7 } when enrollment is pending.
 * For Web UI: Returns { "ok":1, "status":"waiting|capturing|done|error", "fingerprintId":7 }
 */
router.get('/enroll/status', (req, res) => {
  cleanupPending();

  if (!pendingEnrollment) {
    return res.json({ ok: 1, active: 0, status: 'idle' });
  }

  return res.json({
    ok: 1,
    active: pendingEnrollment.active ? 1 : 0,
    status: pendingEnrollment.status,
    message: pendingEnrollment.message,
    fingerprintId: pendingEnrollment.fingerprintId,
    name: pendingEnrollment.name,
    rollNumber: pendingEnrollment.rollNumber,
  });
});

/**
 * POST /api/esp/enroll/fingerprint
 * Called by ESP32 after successfully capturing & storing a fingerprint.
 * Body: { "fingerprintId": 7 }
 * This completes the enrollment by creating the student in the DB.
 */
router.post('/enroll/fingerprint', async (req, res) => {
  try {
    cleanupPending();

    const { fingerprintId } = req.body;

    if (fingerprintId === undefined || fingerprintId === null) {
      return res.status(400).json({ ok: 0, err: 'fingerprintId required' });
    }

    if (!pendingEnrollment || !pendingEnrollment.active) {
      return res.status(400).json({ ok: 0, err: 'no_pending' });
    }

    const biometricId = String(fingerprintId);

    // Check for duplicate biometric
    const existingBio = await Student.findOne({ biometricId });
    if (existingBio) {
      pendingEnrollment.status = 'error';
      pendingEnrollment.message = 'Biometric ID already registered';
      return res.status(409).json({ ok: 0, err: 'bio_exists' });
    }

    // Create student in MongoDB
    const student = await Student.create({
      name: pendingEnrollment.name,
      rollNumber: pendingEnrollment.rollNumber,
      email: pendingEnrollment.email,
      biometricId,
    });

    // Mark enrollment as done
    pendingEnrollment.status = 'done';
    pendingEnrollment.fingerprintId = fingerprintId;
    pendingEnrollment.message = `${pendingEnrollment.name} registered successfully!`;
    pendingEnrollment.active = false;

    console.log(`✅ Enrolled ${student.name} with biometricId=${biometricId}`);

    return res.json({
      ok: 1,
      name: student.name,
      roll: student.rollNumber,
      bioId: biometricId,
    });
  } catch (err) {
    console.error('Enroll fingerprint error:', err);
    if (pendingEnrollment) {
      pendingEnrollment.status = 'error';
      pendingEnrollment.message = 'Server error during enrollment';
    }
    return res.status(500).json({ ok: 0, err: 'server_error' });
  }
});

/**
 * POST /api/esp/enroll/cancel
 * Called by Web UI to cancel a pending enrollment.
 */
router.post('/enroll/cancel', (req, res) => {
  pendingEnrollment = null;
  console.log('❌ Enrollment cancelled');
  return res.json({ ok: 1 });
});

// ─────────────────────────────────────────
//  LAST SCAN — Gate Display Polling
// ─────────────────────────────────────────

/**
 * GET /api/esp/last-scan
 * Polled by the gate display web page to show real-time scan results.
 * Returns the most recent scan result (login or logout) from the ESP32.
 * Auto-expires after 15 seconds so stale results don't show.
 */
router.get('/last-scan', (req, res) => {
  if (!lastScan) {
    return res.json({ ok: 1, hasScan: false });
  }

  // Auto-expire after 15 seconds
  if (Date.now() - lastScan.timestamp > 15000) {
    lastScan = null;
    return res.json({ ok: 1, hasScan: false });
  }

  return res.json({
    ok: 1,
    hasScan: true,
    ...lastScan,
  });
});

/**
 * POST /api/esp/last-scan/clear
 * Called by gate display after showing the result to prevent re-display.
 */
router.post('/last-scan/clear', (req, res) => {
  lastScan = null;
  return res.json({ ok: 1 });
});

module.exports = router;
