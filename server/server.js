require('dotenv').config();

const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const bcrypt = require('bcryptjs');

const { connectMongo, testMysql, initMysqlTables, mysqlPool } = require('./config/db');
const { createTransporter } = require('./config/mail');
const Workstations = require('./models/mysql/workstations');

// Route imports
const authRoutes = require('./routes/auth');
const studentRoutes = require('./routes/students');
const attendanceRoutes = require('./routes/attendance');
const workstationRoutes = require('./routes/workstations');
const feedbackRoutes = require('./routes/feedback');
const adminRoutes = require('./routes/admin');
const espRoutes = require('./routes/esp');

const app = express();
const PORT = process.env.PORT || 5000;

// ─── Middleware ───
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// ─── API Routes ───
app.use('/api/auth', authRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/workstations', workstationRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/esp', espRoutes);

// ─── Health Check ───
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── Startup ───
async function start() {
  console.log('\n═══════════════════════════════════════════');
  console.log('  Biometric Smart Lab Management System');
  console.log('═══════════════════════════════════════════\n');

  // 1. Connect databases
  await connectMongo();
  await testMysql();

  // 2. Initialize MySQL tables
  await initMysqlTables();

  // 3. Seed workstations
  const totalWS = parseInt(process.env.TOTAL_WORKSTATIONS) || 30;
  try {
    await Workstations.seed(totalWS);
  } catch (err) {
    console.log('   Workstation seeding skipped (may already exist)');
  }

  // 4. Seed admin password hash
  try {
    const [rows] = await mysqlPool.query(
      "SELECT config_value FROM admin_config WHERE config_key = 'admin_password_hash'"
    );
    if (!rows.length) {
      const plainPassword = process.env.ADMIN_PASSWORD || 'admin123';
      const hash = await bcrypt.hash(plainPassword, 10);
      await mysqlPool.query(
        "INSERT INTO admin_config (config_key, config_value) VALUES ('admin_password_hash', ?)",
        [hash]
      );
      console.log(`✅ Admin password seeded (default: ${plainPassword})`);
    } else {
      console.log('✅ Admin password already configured');
    }
  } catch (err) {
    console.error('   Admin password seeding failed:', err.message);
  }

  // 5. Initialize email transporter
  createTransporter();

  // 6. Start server
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n🚀 Server running on http://localhost:${PORT}`);
    console.log(`   API base: http://localhost:${PORT}/api\n`);
  });
}

start().catch((err) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
