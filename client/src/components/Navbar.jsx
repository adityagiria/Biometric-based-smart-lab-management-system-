import React from 'react';
import { Link, useLocation } from 'react-router-dom';

export default function Navbar({ title, showHome = true }) {
  const location = useLocation();

  return (
    <nav style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: 'var(--space-md) var(--space-xl)',
      background: 'rgba(0, 0, 0, 0.4)',
      borderBottom: '1px solid var(--border-color)',
      position: 'sticky',
      top: 0,
      zIndex: 100,
      backdropFilter: 'blur(16px)',
      WebkitBackdropFilter: 'blur(16px)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)' }}>
        <span style={{ fontSize: '1.4rem' }}>🔬</span>
        <h4 style={{ margin: 0, fontSize: '0.95rem' }}>
          {title || 'Biometric Lab System'}
        </h4>
      </div>

      {showHome && location.pathname !== '/' && (
        <Link to="/" className="btn btn-ghost btn-sm">
          ← Back to Home
        </Link>
      )}
    </nav>
  );
}
