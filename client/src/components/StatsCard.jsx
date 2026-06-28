import React from 'react';

export default function StatsCard({ icon, label, value, color }) {
  return (
    <div className="glass-card" style={{ padding: 'var(--space-lg)' }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div>
          <p style={{
            fontSize: '0.72rem',
            color: 'var(--text-muted)',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            fontWeight: 700,
            marginBottom: '6px',
          }}>
            {label}
          </p>
          <p style={{
            fontSize: '2rem',
            fontWeight: 800,
            color: color || 'var(--text-heading)',
            lineHeight: 1,
          }}>
            {value}
          </p>
        </div>
        <span style={{
          fontSize: '2.2rem',
          opacity: 0.6,
        }}>
          {icon}
        </span>
      </div>
    </div>
  );
}
