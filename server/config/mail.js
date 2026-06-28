const nodemailer = require('nodemailer');

let transporter = null;

function createTransporter() {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass) {
    console.log('⚠️  SMTP credentials not configured — emails will be logged to console only.');
    return null;
  }

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: { user, pass },
  });

  transporter.verify((err) => {
    if (err) {
      console.error('❌ SMTP verification failed:', err.message);
      transporter = null;
    } else {
      console.log('✅ SMTP transporter ready');
    }
  });

  return transporter;
}

function getTransporter() {
  return transporter;
}

module.exports = { createTransporter, getTransporter };
