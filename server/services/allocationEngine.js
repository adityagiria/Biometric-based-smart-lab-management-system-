const Workstations = require('../models/mysql/workstations');

/**
 * Allocation Engine
 * Finds the first available workstation and assigns it to the student.
 * Returns the allocated workstation or null if all are occupied.
 */
const AllocationEngine = {
  async allocate(studentId, studentName) {
    // Check if student already has a workstation
    const existing = await Workstations.getByStudentId(studentId);
    if (existing) {
      return { alreadyAllocated: true, workstation: existing };
    }

    // Find first available workstation
    const available = await Workstations.getAvailable();
    if (!available) {
      return { alreadyAllocated: false, workstation: null, error: 'No workstations available' };
    }

    // Allocate the workstation
    await Workstations.allocate(available.id, studentId, studentName);
    return {
      alreadyAllocated: false,
      workstation: { ...available, status: 'occupied', current_student_id: studentId },
    };
  },

  async deallocate(studentId) {
    await Workstations.release(studentId);
  },
};

module.exports = AllocationEngine;
