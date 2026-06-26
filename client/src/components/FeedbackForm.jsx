import React, { useState } from 'react';
import api from '../utils/api';

export default function FeedbackForm({ students, onSubmitted }) {
  const [studentId, setStudentId] = useState('');
  const [adminName, setAdminName] = useState('');
  const [feedbackText, setFeedbackText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!studentId || !feedbackText.trim()) {
      setMessage({ type: 'error', text: 'Please select a student and enter feedback' });
      return;
    }

    setSubmitting(true);
    setMessage(null);

    try {
      const result = await api.submitFeedback({
        studentId,
        adminName: adminName || 'Admin',
        feedbackText: feedbackText.trim(),
      });

      const emailNote = result.emailSent
        ? 'Email sent to student ✓'
        : 'Feedback saved (email will be sent when SMTP is configured)';

      setMessage({ type: 'success', text: `Feedback submitted! ${emailNote}` });
      setStudentId('');
      setFeedbackText('');
      onSubmitted?.();
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {message && (
        <div className={`alert alert-${message.type}`}>{message.text}</div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
        <div className="form-group">
          <label className="form-label" htmlFor="feedback-student-select">Select Student</label>
          <select
            id="feedback-student-select"
            className="select"
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
          >
            <option value="">Choose a student…</option>
            {(students || []).map((s) => (
              <option key={s._id} value={s._id}>
                {s.name} ({s.rollNumber})
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="feedback-admin-name">Your Name (Reviewer)</label>
          <input
            id="feedback-admin-name"
            className="input"
            placeholder="e.g. Prof. Sharma"
            value={adminName}
            onChange={(e) => setAdminName(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="feedback-text">Feedback</label>
          <textarea
            id="feedback-text"
            className="textarea"
            placeholder="Write your performance feedback here…"
            value={feedbackText}
            onChange={(e) => setFeedbackText(e.target.value)}
            rows={5}
          />
        </div>

        <button
          type="submit"
          className="btn btn-primary"
          disabled={submitting}
          id="submit-feedback-btn"
        >
          {submitting ? 'Sending…' : '📧 Submit & Send Email'}
        </button>
      </div>
    </form>
  );
}
