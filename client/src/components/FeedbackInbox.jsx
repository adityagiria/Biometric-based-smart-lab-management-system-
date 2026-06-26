import React from 'react';

export default function FeedbackInbox({ feedbackList }) {
  if (!feedbackList || feedbackList.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon">📭</div>
        <p>No feedback received yet</p>
      </div>
    );
  }

  return (
    <div>
      {feedbackList.map((fb, i) => (
        <div key={fb.id || i} className="feedback-card glass-card glass-card--static">
          <div className="feedback-meta">
            <span>
              From: <strong style={{ color: 'var(--accent-purple)' }}>{fb.admin_name}</strong>
            </span>
            <span>
              {new Date(fb.created_at).toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          </div>
          <div className="feedback-body">{fb.feedback_text}</div>
          <div style={{
            marginTop: 'var(--space-sm)',
            display: 'flex',
            justifyContent: 'flex-end',
          }}>
            {fb.email_sent ? (
              <span className="badge badge-green">📧 Email Sent</span>
            ) : (
              <span className="badge badge-yellow">📧 Pending</span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
