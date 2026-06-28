const { mysqlPool } = require('../../config/db');

const Feedback = {
  async create(data) {
    const { studentId, rollNumber, studentName, studentEmail, adminName, feedbackText } = data;
    const [result] = await mysqlPool.query(
      `INSERT INTO feedback (student_id, roll_number, student_name, student_email, admin_name, feedback_text)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [studentId, rollNumber, studentName, studentEmail, adminName || 'Admin', feedbackText]
    );
    return result;
  },

  async markEmailSent(feedbackId) {
    await mysqlPool.query(
      'UPDATE feedback SET email_sent = 1 WHERE id = ?',
      [feedbackId]
    );
  },

  async getAll() {
    const [rows] = await mysqlPool.query(
      'SELECT * FROM feedback ORDER BY created_at DESC'
    );
    return rows;
  },

  async getByStudent(studentId) {
    const [rows] = await mysqlPool.query(
      'SELECT * FROM feedback WHERE student_id = ? ORDER BY created_at DESC',
      [studentId]
    );
    return rows;
  },
};

module.exports = Feedback;
