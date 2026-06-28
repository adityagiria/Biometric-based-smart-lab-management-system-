const { mysqlPool } = require('../../config/db');

const Workstations = {
  async getAll() {
    const [rows] = await mysqlPool.query(
      'SELECT * FROM workstations ORDER BY id ASC'
    );
    return rows;
  },

  async getAvailable() {
    const [rows] = await mysqlPool.query(
      "SELECT * FROM workstations WHERE status = 'available' ORDER BY id ASC LIMIT 1"
    );
    return rows[0] || null;
  },

  async allocate(workstationId, studentId, studentName) {
    const [result] = await mysqlPool.query(
      `UPDATE workstations SET status = 'occupied', current_student_id = ?, current_student_name = ?
       WHERE id = ?`,
      [studentId, studentName, workstationId]
    );
    return result;
  },

  async release(studentId) {
    const [result] = await mysqlPool.query(
      `UPDATE workstations SET status = 'available', current_student_id = NULL, current_student_name = ''
       WHERE current_student_id = ?`,
      [studentId]
    );
    return result;
  },

  async getByStudentId(studentId) {
    const [rows] = await mysqlPool.query(
      'SELECT * FROM workstations WHERE current_student_id = ?',
      [studentId]
    );
    return rows[0] || null;
  },

  async seed(totalWorkstations) {
    const [existing] = await mysqlPool.query('SELECT COUNT(*) as count FROM workstations');
    if (existing[0].count > 0) return;

    const values = [];
    for (let i = 1; i <= totalWorkstations; i++) {
      values.push([`System-${i}`]);
    }
    await mysqlPool.query(
      'INSERT INTO workstations (system_number) VALUES ?',
      [values]
    );
    console.log(`✅ Seeded ${totalWorkstations} workstations`);
  },
};

module.exports = Workstations;
