import React, { useState, useEffect, useRef } from 'react';
import api from '../utils/api';

/**
 * EnrollmentForm — Three-step student registration:
 *   1. Admin password verification
 *   2. Student info form (name, roll, email)
 *   3. Fingerprint capture via ESP32 sensor (polls backend for status)
 */
export default function EnrollmentForm({ onRegistered, onCancel }) {
  const [step, setStep] = useState('password'); // 'password' | 'form' | 'capture'
  const [adminPassword, setAdminPassword] = useState('');
  const [name, setName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Fingerprint capture state
  const [captureStatus, setCaptureStatus] = useState('waiting'); // waiting | capturing | done | error
  const [captureMessage, setCaptureMessage] = useState('Place finger on sensor...');
  const pollRef = useRef(null);

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  // ─── Step 1: Admin Password ───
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

  // ─── Step 2: Student Info → Start Enrollment ───
  const handleStartEnrollment = async (e) => {
    e.preventDefault();
    setError('');

    if (!name || !rollNumber || !email) {
      setError('All fields are required');
      return;
    }

    setLoading(true);
    try {
      // Tell the backend to create a pending enrollment session
      await api.startEnrollment({
        name,
        rollNumber,
        email,
        adminPassword,
      });

      // Move to fingerprint capture step
      setStep('capture');
      setCaptureStatus('waiting');
      setCaptureMessage('Waiting for ESP32... Place finger on sensor.');

      // Start polling for enrollment status
      startPolling();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // ─── Step 3: Poll for fingerprint capture status ───
  const startPolling = () => {
    if (pollRef.current) clearInterval(pollRef.current);

    pollRef.current = setInterval(async () => {
      try {
        const data = await api.pollEnrollStatus();

        if (data.status === 'done') {
          clearInterval(pollRef.current);
          pollRef.current = null;
          setCaptureStatus('done');
          setCaptureMessage(data.message || 'Registration complete!');

          // Auto-close after a short delay
          setTimeout(() => {
            onRegistered?.();
          }, 2000);
        } else if (data.status === 'error') {
          clearInterval(pollRef.current);
          pollRef.current = null;
          setCaptureStatus('error');
          setCaptureMessage(data.message || 'Enrollment failed');
        } else if (data.status === 'capturing') {
          setCaptureStatus('capturing');
          setCaptureMessage('Fingerprint detected! Processing...');
        } else if (data.status === 'idle' || data.active === 0) {
          // Enrollment was cancelled or expired
          clearInterval(pollRef.current);
          pollRef.current = null;
          setCaptureStatus('error');
          setCaptureMessage('Enrollment session expired. Try again.');
        }
        // 'waiting' — still waiting for finger, keep polling
      } catch {
        // Network error — keep polling, ESP32 might be slow
      }
    }, 1500); // Poll every 1.5 seconds
  };

  const handleCancel = async () => {
    if (pollRef.current) clearInterval(pollRef.current);
    try {
      await api.cancelEnrollment();
    } catch {
      // Ignore cancel errors
    }
    onCancel?.();
  };

  // ─── Render: Step 1 — Password ───
  if (step === 'password') {
    return (
      <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onCancel?.()}>
        <div className="modal-content">
          <h3 style={{ marginBottom: 'var(--space-md)' }}>Admin Authentication</h3>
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

  // ─── Render: Step 2 — Student Info ───
  if (step === 'form') {
    return (
      <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && handleCancel}>
        <div className="modal-content">
          <h3 style={{ marginBottom: 'var(--space-md)' }}>Register New Student</h3>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleStartEnrollment}>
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

              <div style={{ display: 'flex', gap: 'var(--space-md)', justifyContent: 'flex-end', marginTop: 'var(--space-sm)' }}>
                <button type="button" className="btn btn-ghost" onClick={handleCancel}>Cancel</button>
                <button type="submit" className="btn btn-success" disabled={loading} id="enroll-submit-btn">
                  {loading ? 'Starting…' : 'Next → Scan Fingerprint'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // ─── Render: Step 3 — Fingerprint Capture ───
  if (step === 'capture') {
    const statusIcon = {
      waiting: '👆',
      capturing: '⏳',
      done: '✅',
      error: '❌',
    }[captureStatus];

    const statusColor = {
      waiting: 'var(--accent)',
      capturing: 'var(--warning, #f59e0b)',
      done: 'var(--success, #10b981)',
      error: 'var(--danger, #ef4444)',
    }[captureStatus];

    return (
      <div className="modal-overlay">
        <div className="modal-content" style={{ textAlign: 'center' }}>
          <h3 style={{ marginBottom: 'var(--space-lg)' }}>Fingerprint Capture</h3>

          {/* Fingerprint icon with pulse animation */}
          <div style={{
            fontSize: '4rem',
            marginBottom: 'var(--space-md)',
            animation: captureStatus === 'waiting' ? 'pulse 2s infinite' : 'none',
          }}>
            {statusIcon}
          </div>

          <p style={{
            color: statusColor,
            fontSize: '1.1rem',
            fontWeight: 600,
            marginBottom: 'var(--space-sm)',
          }}>
            {captureMessage}
          </p>

          <p style={{
            color: 'var(--text-secondary)',
            fontSize: '0.85rem',
            marginBottom: 'var(--space-lg)',
          }}>
            {captureStatus === 'waiting' && 'The sensor requires TWO scans of the same finger.'}
            {captureStatus === 'capturing' && 'Please wait while the fingerprint is being processed...'}
            {captureStatus === 'done' && `${name} has been registered successfully!`}
            {captureStatus === 'error' && 'You can try again by starting a new enrollment.'}
          </p>

          {/* Student info summary */}
          <div style={{
            background: 'var(--bg-elevated, rgba(255,255,255,0.05))',
            borderRadius: 'var(--radius-lg, 12px)',
            padding: 'var(--space-md)',
            marginBottom: 'var(--space-lg)',
            textAlign: 'left',
          }}>
            <p style={{ margin: '4px 0', fontSize: '0.85rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>Name: </span>{name}
            </p>
            <p style={{ margin: '4px 0', fontSize: '0.85rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>Roll: </span>{rollNumber}
            </p>
            <p style={{ margin: '4px 0', fontSize: '0.85rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>Email: </span>{email}
            </p>
          </div>

          <div style={{ display: 'flex', gap: 'var(--space-md)', justifyContent: 'center' }}>
            {captureStatus !== 'done' && (
              <button className="btn btn-ghost" onClick={handleCancel}>
                Cancel Enrollment
              </button>
            )}
            {captureStatus === 'done' && (
              <button className="btn btn-primary" onClick={() => onRegistered?.()}>
                Done
              </button>
            )}
            {captureStatus === 'error' && (
              <button className="btn btn-primary" onClick={() => setStep('form')}>
                Try Again
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
}
