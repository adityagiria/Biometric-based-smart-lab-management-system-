import React, { useState } from 'react';
import api from '../utils/api';

export default function EnrollmentForm({ onRegistered, onCancel }) {
  const [step, setStep] = useState('password'); // 'password' | 'form'
  const [adminPassword, setAdminPassword] = useState('');
  const [name, setName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [email, setEmail] = useState('');
  const [biometricId, setBiometricId] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handlePasswordVerify = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.verifyAdminPassword(adminPassword);
      setStep('form');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');

    if (!name || !rollNumber || !email || !biometricId) {
      setError('All fields are required');
      return;
    }

    setLoading(true);
    try {
      await api.registerStudent({
        name,
        rollNumber,
        email,
        biometricId,
        adminPassword,
      });
      onRegistered?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (step === 'password') {
    return (
      <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onCancel?.()}>
        <div className="modal-content">
          <h3 style={{ marginBottom: 'var(--space-md)' }}>🔒 Admin Authentication</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: 'var(--space-lg)' }}>
            Enter the admin password to register a new student.
          </p>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handlePasswordVerify}>
            <div className="form-group" style={{ marginBottom: 'var(--space-lg)' }}>
              <label className="form-label" htmlFor="admin-password-input">Admin Password</label>
              <input
                id="admin-password-input"
                className="input"
                type="password"
                placeholder="Enter admin password"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                autoFocus
              />
            </div>
            <div style={{ display: 'flex', gap: 'var(--space-md)', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Verifying…' : 'Verify'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onCancel?.()}>
      <div className="modal-content">
        <h3 style={{ marginBottom: 'var(--space-md)' }}>📝 Register New Student</h3>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleRegister}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="enroll-name">Full Name</label>
              <input
                id="enroll-name"
                className="input"
                placeholder="e.g. Aarav Patel"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="enroll-roll">Roll Number</label>
              <input
                id="enroll-roll"
                className="input"
                placeholder="e.g. CSE-2024-042"
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="enroll-email">Email</label>
              <input
                id="enroll-email"
                className="input"
                type="email"
                placeholder="e.g. aarav@university.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="enroll-bio">Biometric ID</label>
              <input
                id="enroll-bio"
                className="input"
                placeholder="e.g. BIO-006"
                value={biometricId}
                onChange={(e) => setBiometricId(e.target.value)}
              />
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                In production, this is captured from the fingerprint sensor.
              </span>
            </div>

            <div style={{ display: 'flex', gap: 'var(--space-md)', justifyContent: 'flex-end', marginTop: 'var(--space-sm)' }}>
              <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
              <button type="submit" className="btn btn-success" disabled={loading} id="enroll-submit-btn">
                {loading ? 'Registering…' : '✅ Register Student'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
