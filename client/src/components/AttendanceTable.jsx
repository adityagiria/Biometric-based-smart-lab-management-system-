import React from 'react';

export default function AttendanceTable({ logs, showStudent = true }) {
  if (!logs || logs.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon">📋</div>
        <p>No attendance records found</p>
      </div>
    );
  }

  const formatTime = (dt) => {
    if (!dt) return '—';
    return new Date(dt).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDate = (dt) => {
    if (!dt) return '—';
    return new Date(dt).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <div style={{ overflowX: 'auto' }}>
      <table className="data-table">
        <thead>
          <tr>
            {showStudent && <th>Student</th>}
            {showStudent && <th>Roll No.</th>}
            <th>Date</th>
            <th>Login</th>
            <th>Logout</th>
            <th>System</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {logs.map((log, i) => (
            <tr key={log.id || i}>
              {showStudent && <td>{log.student_name || '—'}</td>}
              {showStudent && <td><code style={{ color: 'var(--accent-purple)' }}>{log.roll_number}</code></td>}
              <td>{formatDate(log.date || log.login_time)}</td>
              <td style={{ color: 'var(--accent-green)' }}>{formatTime(log.login_time)}</td>
              <td style={{ color: log.logout_time ? 'var(--accent-orange)' : 'var(--text-muted)' }}>
                {formatTime(log.logout_time)}
              </td>
              <td>{log.system_number || '—'}</td>
              <td>
                {log.logout_time ? (
                  <span className="badge badge-blue">Completed</span>
                ) : (
                  <span className="badge badge-green">Present</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
