import React from 'react';

export default function WorkstationMap({ workstations }) {
  if (!workstations || workstations.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon">🖥️</div>
        <p>No workstations configured</p>
      </div>
    );
  }

  const occupied = workstations.filter((w) => w.status === 'occupied').length;
  const available = workstations.length - occupied;

  return (
    <div>
      <div style={{
        display: 'flex',
        gap: 'var(--space-lg)',
        marginBottom: 'var(--space-lg)',
        fontSize: '0.85rem',
      }}>
        <span>
          <span style={{
            display: 'inline-block',
            width: '10px',
            height: '10px',
            borderRadius: '50%',
            background: 'var(--accent-green)',
            marginRight: '6px',
          }} />
          Available: <strong>{available}</strong>
        </span>
        <span>
          <span style={{
            display: 'inline-block',
            width: '10px',
            height: '10px',
            borderRadius: '50%',
            background: 'var(--accent-red)',
            marginRight: '6px',
          }} />
          Occupied: <strong>{occupied}</strong>
        </span>
      </div>

      <div className="ws-grid">
        {workstations.map((ws) => (
          <div
            key={ws.id}
            className={`ws-tile ${ws.status === 'available' ? 'ws-tile--available' : 'ws-tile--occupied'}`}
            title={ws.status === 'occupied' ? `Occupied by ${ws.current_student_name}` : 'Available'}
          >
            <div className="ws-number" style={{
              color: ws.status === 'available' ? 'var(--accent-green)' : 'var(--accent-red)',
            }}>
              {ws.system_number}
            </div>
            <div className="ws-status">
              {ws.status === 'available' ? '✅ Free' : '🔴 In Use'}
            </div>
            {ws.status === 'occupied' && ws.current_student_name && (
              <div className="ws-student">{ws.current_student_name}</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
