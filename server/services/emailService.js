const { getTransporter } = require('../config/mail');

/**
 * Email Service
 * Sends emails via Nodemailer SMTP transporter.
 * Falls back to console logging when SMTP is not configured.
 */
const EmailService = {
  async sendFeedbackEmail(studentEmail, studentName, feedbackText, adminName, timestamp) {
    const subject = `Performance Feedback — Biometric Lab System`;
    const html = `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #1a1a2e; color: #e2e8f0; border-radius: 12px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 24px 32px;">
          <h1 style="margin: 0; font-size: 20px; color: #fff;">📋 Performance Feedback</h1>
          <p style="margin: 4px 0 0; color: rgba(255,255,255,0.8); font-size: 14px;">Biometric Smart Lab Management System</p>
        </div>
        <div style="padding: 28px 32px;">
          <p style="margin: 0 0 16px;">Hello <strong>${studentName}</strong>,</p>
          <p style="margin: 0 0 16px;">You have received new performance feedback from your lab administrator:</p>
          <div style="background: rgba(102, 126, 234, 0.15); border-left: 4px solid #667eea; padding: 16px 20px; border-radius: 0 8px 8px 0; margin: 0 0 20px;">
            <p style="margin: 0; font-size: 15px; line-height: 1.6;">${feedbackText}</p>
          </div>
          <table style="width: 100%; font-size: 13px; color: #a0aec0;">
            <tr><td style="padding: 4px 0;"><strong>Reviewer:</strong></td><td>${adminName}</td></tr>
            <tr><td style="padding: 4px 0;"><strong>Date:</strong></td><td>${new Date(timestamp).toLocaleString()}</td></tr>
          </table>
        </div>
        <div style="background: rgba(255,255,255,0.05); padding: 16px 32px; text-align: center; font-size: 12px; color: #718096;">
          This is an automated email from the Biometric Smart Lab Management System.
        </div>
      </div>
    `;

    const transporter = getTransporter();

    if (!transporter) {
      console.log('───── EMAIL (console fallback) ─────');
      console.log(`To:      ${studentEmail}`);
      console.log(`Subject: ${subject}`);
      console.log(`Body:    Feedback for ${studentName} from ${adminName}: ${feedbackText}`);
      console.log('────────────────────────────────────');
      return { sent: false, reason: 'SMTP not configured' };
    }

    try {
      const info = await transporter.sendMail({
        from: `"Lab Admin" <${process.env.SMTP_USER}>`,
        to: studentEmail,
        subject,
        html,
      });
      console.log(`📧 Email sent to ${studentEmail}: ${info.messageId}`);
      return { sent: true, messageId: info.messageId };
    } catch (err) {
      console.error('❌ Email send failed:', err.message);
      return { sent: false, reason: err.message };
    }
  },

  async sendAllocationEmail(studentEmail, studentName, systemNumber) {
    const subject = `System Allocated — ${systemNumber}`;
    const html = `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #1a1a2e; color: #e2e8f0; border-radius: 12px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #38b2ac 0%, #4299e1 100%); padding: 24px 32px;">
          <h1 style="margin: 0; font-size: 20px; color: #fff;">🖥️ System Allocated</h1>
        </div>
        <div style="padding: 28px 32px;">
          <p>Hello <strong>${studentName}</strong>,</p>
          <p>You have been allocated <strong style="color: #38b2ac; font-size: 18px;">${systemNumber}</strong> in the lab.</p>
          <p style="color: #a0aec0; font-size: 13px;">Please proceed to your assigned workstation.</p>
        </div>
      </div>
    `;

    const transporter = getTransporter();
    if (!transporter) {
      console.log(`📧 [Console] Allocation email → ${studentEmail}: ${systemNumber}`);
      return { sent: false, reason: 'SMTP not configured' };
    }

    try {
      await transporter.sendMail({
        from: `"Lab Admin" <${process.env.SMTP_USER}>`,
        to: studentEmail,
        subject,
        html,
      });
      return { sent: true };
    } catch (err) {
      return { sent: false, reason: err.message };
    }
  },
};

module.exports = EmailService;
