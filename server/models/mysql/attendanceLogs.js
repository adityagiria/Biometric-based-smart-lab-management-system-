const { mysqlPool } = require('../../config/db');

const AttendanceLogs = {
  async logIn(studentId, rollNumber, studentName, workstationId, systemNumber) {
    const [result] = await mysqlPool.query(
      `INSERT INTO attendance_logs (student_id, roll_number, student_name, workstation_id, system_number)
       VALUES (?, ?, ?, ?, ?)`,
      [studentId, rollNumber, studentName, workstationId, systemNumber]
    );
    return result;
  },

  async logOut(studentId) {
    const [result] = await mysqlPool.query(
      `UPDATE attendance_logs SET logout_time = NOW()
       WHERE student_id = ? AND logout_time IS NULL
       ORDER BY login_time DESC LIMIT 1`,
      [studentId]
    );
    return result;
  },

  async getAll(filters = {}) {
    let query = 'SELECT * FROM attendance_logs';
    const params = [];
    const conditions = [];

    if (filters.rollNumber) {
      conditions.push('roll_number = ?');
      params.push(filters.rollNumber);
    }
    if (filters.dateFrom) {
      conditions.push('date >= ?');
      params.push(filters.dateFrom);
    }
    if (filters.dateTo) {
      conditions.push('date <= ?');
      params.push(filters.dateTo);
    }
    if (filters.studentId) {
      conditions.push('student_id = ?');
      params.push(filters.studentId);
    }

    if (conditions.length) {
      query += ' WHERE ' + conditions.join(' AND ');
    }
    query += ' ORDER BY login_time DESC';

    if (filters.limit) {
      query += ' LIMIT ?';
      params.push(parseInt(filters.limit));
    }

    const [rows] = await mysqlPool.query(query, params);
    return rows;
  },

  async getByStudent(studentId) {
    const [rows] = await mysqlPool.query(
      'SELECT * FROM attendance_logs WHERE student_id = ? ORDER BY login_time DESC',
      [studentId]
    );
    return rows;
  },

  async getCurrentlyPresent() {
    const [rows] = await mysqlPool.query(
      'SELECT * FROM attendance_logs WHERE logout_time IS NULL AND date = CURDATE()'
    );
    return rows;
  },
};

module.exports = AttendanceLogs;
