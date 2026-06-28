const mongoose = require('mongoose');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

// ─── In-Memory Database Store (Fallback) ───
const inMemoryStudents = [
  {
    _id: 'mock-stud-1',
    name: 'Aditya Vardhan',
    rollNumber: 'CSE-2024-042',
    email: 'aditya@example.com',
    biometricId: '1',
    registeredAt: new Date()
  }
];

const inMemoryWorkstations = [];
const inMemoryAttendance = [];
const inMemoryFeedback = [];
const inMemoryConfig = {};

// Helper to check if mock is active
let useMock = false;

// ─── MongoDB Connection ───
async function connectMongo() {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/biometric_lab', {
      serverSelectionTimeoutMS: 3000
    });
    console.log('✅ MongoDB connected');
  } catch (err) {
    console.error('❌ MongoDB connection failed:', err.message);
    console.log('   Switching to In-Memory Student Database Fallback...');
    useMock = true;
    setupStudentMock();
  }
}

function setupStudentMock() {
  try {
    const Student = require('../models/Student');

    Student.find = function(filter) {
      let list = [...inMemoryStudents];
      if (filter && filter.$or) {
        const search = filter.$or[0].name.$regex;
        if (search) {
          list = list.filter(s =>
            s.name.toLowerCase().includes(search.toLowerCase()) ||
            s.rollNumber.toLowerCase().includes(search.toLowerCase())
          );
        }
      }
      const query = {
        sort: function() {
          return query;
        },
        lean: function() {
          return query;
        },
        then: function(resolve) {
          resolve(list);
        }
      };
      return query;
    };

    Student.findById = async function(id) {
      return inMemoryStudents.find(s => s._id === String(id)) || null;
    };

    Student.findOne = async function(query) {
      if (query.rollNumber) {
        return inMemoryStudents.find(s => s.rollNumber.toLowerCase() === query.rollNumber.toLowerCase()) || null;
      }
      if (query.biometricId) {
        return inMemoryStudents.find(s => String(s.biometricId) === String(query.biometricId)) || null;
      }
      return null;
    };

    Student.create = async function(data) {
      const newStudent = {
        _id: 'mock-stud-' + (inMemoryStudents.length + 1),
        registeredAt: new Date(),
        ...data
      };
      inMemoryStudents.push(newStudent);
      return newStudent;
    };

    Student.findByIdAndUpdate = async function(id, data, options) {
      const index = inMemoryStudents.findIndex(s => s._id === String(id));
      if (index === -1) return null;
      inMemoryStudents[index] = { ...inMemoryStudents[index], ...data };
      return { student: inMemoryStudents[index] };
    };
  } catch (e) {
    console.error('Failed to setup Student mock:', e);
  }
}

// ─── MySQL Connection Pool ───
const mysqlPool = mysql.createPool({
  host: process.env.MYSQL_HOST || 'localhost',
  port: parseInt(process.env.MYSQL_PORT) || 3306,
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || '',
  database: process.env.MYSQL_DATABASE || 'biometric_lab',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  connectTimeout: 3000 // Quick timeout
});

async function testMysql() {
  try {
    const conn = await mysqlPool.getConnection();
    console.log('✅ MySQL connected');
    conn.release();
  } catch (err) {
    console.error('❌ MySQL connection failed:', err.message);
    console.log('   Switching to In-Memory MySQL Database Fallback...');
    useMock = true;
    setupMysqlMock();
  }
}

function setupMysqlMock() {
  mysqlPool.query = async function(sql, params = []) {
    const queryStr = sql.trim().replace(/\s+/g, ' ');

    // 1. admin_config select
    if (queryStr.includes("SELECT config_value FROM admin_config WHERE config_key = 'admin_password_hash'")) {
      const hash = inMemoryConfig['admin_password_hash'] || await bcrypt.hash('admin123', 10);
      inMemoryConfig['admin_password_hash'] = hash;
      return [[{ config_value: hash }]];
    }

    // 2. admin_config insert
    if (queryStr.includes("INSERT INTO admin_config")) {
      inMemoryConfig[params[0]] = params[1];
      return [{}];
    }

    // 3. workstations count
    if (queryStr.includes("SELECT COUNT(*) as count FROM workstations")) {
      return [[{ count: inMemoryWorkstations.length }]];
    }

    // 4. workstations insert (seed)
    if (queryStr.includes("INSERT INTO workstations")) {
      const values = params[0];
      inMemoryWorkstations.length = 0;
      values.forEach((val, idx) => {
        inMemoryWorkstations.push({
          id: idx + 1,
          system_number: val[0],
          status: 'available',
          current_student_id: null,
          current_student_name: ''
        });
      });
      return [{}];
    }

    // 5. workstations select all
    if (queryStr.includes("SELECT * FROM workstations ORDER BY id ASC")) {
      return [inMemoryWorkstations];
    }

    // 6. workstations select first available
    if (queryStr.includes("SELECT * FROM workstations WHERE status = 'available'")) {
      const av = inMemoryWorkstations.find(w => w.status === 'available');
      return [av ? [av] : []];
    }

    // 7. workstations select by student id
    if (queryStr.includes("SELECT * FROM workstations WHERE current_student_id = ?")) {
      const ws = inMemoryWorkstations.find(w => w.current_student_id === String(params[0]));
      return [ws ? [ws] : []];
    }

    // 8. workstations allocate
    if (queryStr.includes("UPDATE workstations SET status = 'occupied'")) {
      const [studentId, studentName, workstationId] = params;
      const ws = inMemoryWorkstations.find(w => w.id === parseInt(workstationId));
      if (ws) {
        ws.status = 'occupied';
        ws.current_student_id = String(studentId);
        ws.current_student_name = studentName;
      }
      return [{ affectedRows: 1 }];
    }

    // 9. workstations release
    if (queryStr.includes("UPDATE workstations SET status = 'available'")) {
      const [studentId] = params;
      const ws = inMemoryWorkstations.find(w => w.current_student_id === String(studentId));
      if (ws) {
        ws.status = 'available';
        ws.current_student_id = null;
        ws.current_student_name = '';
      }
      return [{ affectedRows: 1 }];
    }

    // 10. attendance_logs insert (login)
    if (queryStr.includes("INSERT INTO attendance_logs")) {
      const [studentId, rollNumber, studentName, workstationId, systemNumber] = params;
      const newLog = {
        id: inMemoryAttendance.length + 1,
        student_id: String(studentId),
        roll_number: rollNumber,
        student_name: studentName,
        workstation_id: workstationId,
        system_number: systemNumber,
        login_time: new Date(),
        logout_time: null,
        date: new Date()
      };
      inMemoryAttendance.push(newLog);
      return [{ insertId: newLog.id }];
    }

    // 11. attendance_logs logout
    if (queryStr.includes("UPDATE attendance_logs SET logout_time = NOW()")) {
      const [studentId] = params;
      const log = inMemoryAttendance
        .slice()
        .reverse()
        .find(l => l.student_id === String(studentId) && l.logout_time === null);
      if (log) {
        log.logout_time = new Date();
      }
      return [{ affectedRows: 1 }];
    }

    // 12. attendance_logs currently present
    if (queryStr.includes("SELECT * FROM attendance_logs WHERE logout_time IS NULL")) {
      const activeLogs = inMemoryAttendance.filter(l => l.logout_time === null);
      return [activeLogs];
    }

    // 13. attendance_logs by student id
    if (queryStr.includes("SELECT * FROM attendance_logs WHERE student_id = ?")) {
      const studentId = params[0];
      const logs = inMemoryAttendance
        .filter(l => l.student_id === String(studentId))
        .sort((a, b) => b.login_time - a.login_time);
      return [logs];
    }

    // 14. attendance_logs select with filters
    if (queryStr.includes("SELECT * FROM attendance_logs")) {
      let logs = [...inMemoryAttendance];
      let pIdx = 0;
      if (queryStr.includes("roll_number = ?")) {
        const roll = params[pIdx++];
        logs = logs.filter(l => l.roll_number.toLowerCase() === roll.toLowerCase());
      }
      if (queryStr.includes("date >= ?")) {
        const from = new Date(params[pIdx++]);
        logs = logs.filter(l => new Date(l.date) >= from);
      }
      if (queryStr.includes("date <= ?")) {
        const to = new Date(params[pIdx++]);
        logs = logs.filter(l => new Date(l.date) <= to);
      }
      if (queryStr.includes("student_id = ?")) {
        const studId = params[pIdx++];
        logs = logs.filter(l => l.student_id === String(studId));
      }
      logs.sort((a, b) => b.login_time - a.login_time);
      if (queryStr.includes("LIMIT ?")) {
        const limit = params[pIdx++];
        logs = logs.slice(0, limit);
      }
      return [logs];
    }

    // 15. feedback insert
    if (queryStr.includes("INSERT INTO feedback")) {
      const [studentId, rollNumber, studentName, studentEmail, adminName, feedbackText] = params;
      const newFeedback = {
        id: inMemoryFeedback.length + 1,
        student_id: String(studentId),
        roll_number: rollNumber,
        student_name: studentName,
        student_email: studentEmail,
        admin_name: adminName,
        feedback_text: feedbackText,
        created_at: new Date(),
        email_sent: 0
      };
      inMemoryFeedback.push(newFeedback);
      return [{ insertId: newFeedback.id }];
    }

    // 16. feedback mark email sent
    if (queryStr.includes("UPDATE feedback SET email_sent = 1")) {
      const [feedbackId] = params;
      const fb = inMemoryFeedback.find(f => f.id === parseInt(feedbackId));
      if (fb) fb.email_sent = 1;
      return [{}];
    }

    // 17. feedback select per student
    if (queryStr.includes("SELECT * FROM feedback WHERE student_id = ?")) {
      const studentId = params[0];
      const list = inMemoryFeedback
        .filter(f => f.student_id === String(studentId))
        .sort((a, b) => b.created_at - a.created_at);
      return [list];
    }

    // 18. feedback select all
    if (queryStr.includes("SELECT * FROM feedback")) {
      const list = [...inMemoryFeedback].sort((a, b) => b.created_at - a.created_at);
      return [list];
    }

    // Default dummy return for creation etc.
    return [[]];
  };
}

// ─── Create MySQL tables if they don't exist ───
async function initMysqlTables() {
  if (useMock) {
    console.log('✅ In-Memory MySQL tables initialized');
    return;
  }
  try {
    await mysqlPool.query(`
      CREATE TABLE IF NOT EXISTS attendance_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_id VARCHAR(50) NOT NULL,
        roll_number VARCHAR(30) NOT NULL,
        student_name VARCHAR(100) DEFAULT '',
        login_time DATETIME DEFAULT CURRENT_TIMESTAMP,
        logout_time DATETIME NULL,
        workstation_id INT NULL,
        system_number VARCHAR(20) DEFAULT '',
        date DATE DEFAULT (CURRENT_DATE),
        INDEX idx_roll (roll_number),
        INDEX idx_date (date)
      )
    `);

    await mysqlPool.query(`
      CREATE TABLE IF NOT EXISTS workstations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        system_number VARCHAR(20) NOT NULL UNIQUE,
        status ENUM('available', 'occupied') DEFAULT 'available',
        current_student_id VARCHAR(50) DEFAULT NULL,
        current_student_name VARCHAR(100) DEFAULT ''
      )
    `);

    await mysqlPool.query(`
      CREATE TABLE IF NOT EXISTS feedback (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_id VARCHAR(50) NOT NULL,
        roll_number VARCHAR(30) NOT NULL,
        student_name VARCHAR(100) DEFAULT '',
        student_email VARCHAR(100) DEFAULT '',
        admin_name VARCHAR(100) DEFAULT 'Admin',
        feedback_text TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        email_sent TINYINT(1) DEFAULT 0,
        INDEX idx_student (student_id)
      )
    `);

    await mysqlPool.query(`
      CREATE TABLE IF NOT EXISTS admin_config (
        config_key VARCHAR(50) PRIMARY KEY,
        config_value TEXT NOT NULL
      )
    `);

    console.log('✅ MySQL tables initialized');
  } catch (err) {
    console.error('❌ MySQL table init failed:', err.message);
  }
}

module.exports = { connectMongo, mysqlPool, testMysql, initMysqlTables };
