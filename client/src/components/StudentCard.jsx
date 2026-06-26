import React from 'react';

export default function StudentCard({ student, workstation, onDismiss }) {
  return (
    <div className="result-card glass-card glass-card--static">
      <p style={{
        fontSize: '0.8rem',
        color: 'var(--accent-green)',
        fontWeight: 700,
        textTransform: 'uppercase',
        letterSpacing: '0.12em',
        marginBottom: 'var(--space-md)',
      }}>
        ✅ Authentication Successful
      </p>

      <div className="student-name">{student.name}</div>

      <div className="info-row">
        <div className="info-item">
          <div className="info-label">Roll Number</div>
          <div className="info-value">{student.rollNumber}</div>
        </div>
        <div className="info-item">
          <div className="info-label">Allocated System</div>
          <div className="info-value" style={{ color: 'var(--accent-green)' }}>
            {workstation.systemNumber}
          </div>
        </div>
      </div>

      {onDismiss && (
        <button
          className="btn btn-ghost"
          onClick={onDismiss}
          style={{ marginTop: 'var(--space-xl)' }}
        >
          Done — Return to scanner
        </button>
      )}
    </div>
  );
}
