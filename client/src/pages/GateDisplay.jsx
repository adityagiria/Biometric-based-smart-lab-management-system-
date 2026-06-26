import React, { useState, useEffect, useCallback } from 'react';
import Navbar from '../components/Navbar';
import ScanSimulator from '../components/ScanSimulator';
import StudentCard from '../components/StudentCard';
import EnrollmentForm from '../components/EnrollmentForm';

export default function GateDisplay() {
  const [view, setView] = useState('scan'); // 'scan' | 'result' | 'enroll'
  const [scanResult, setScanResult] = useState(null);
  const [error, setError] = useState('');

  // Auto-reset to scan screen after 10 seconds
  useEffect(() => {
    if (view === 'result') {
      const timer = setTimeout(() => {
        setView('scan');
        setScanResult(null);
      }, 10000);
      return () => clearTimeout(timer);
    }
  }, [view]);

  const handleScanResult = useCallback((result) => {
    setScanResult(result);
    setError('');
    setView('result');
  }, []);

  const handleScanError = useCallback((msg) => {
    setError(msg);
    setScanResult(null);
  }, []);

  const handleEnrollComplete = useCallback(() => {
    setView('scan');
    setError('');
    // Show success briefly
    setError('');
    setScanResult(null);
    alert('Student registered successfully! They can now scan their fingerprint.');
  }, []);

  return (
    <div>
      <Navbar title="Gate Display — Lab Entry Terminal" />

      <div className="gate-screen">
        <div className="gate-title">
          <h1>
            <span>Biometric Lab Entry</span>
          </h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: 'var(--space-sm)' }}>
            Scan your fingerprint to check in
          </p>
        </div>

        {error && (
          <div className="alert alert-error" style={{
            position: 'relative',
            zIndex: 1,
            maxWidth: '400px',
            textAlign: 'center',
          }}>
            {error}
          </div>
        )}

        {view === 'scan' && (
          <ScanSimulator onResult={handleScanResult} onError={handleScanError} />
        )}

        {view === 'result' && scanResult && (
          <StudentCard
            student={scanResult.student}
            workstation={scanResult.workstation}
            onDismiss={() => { setView('scan'); setScanResult(null); }}
          />
        )}

        {view === 'enroll' && (
          <EnrollmentForm
            onRegistered={handleEnrollComplete}
            onCancel={() => setView('scan')}
          />
        )}

        {/* Add Student Button */}
        {view === 'scan' && (
          <button
            className="btn btn-ghost"
            onClick={() => setView('enroll')}
            style={{
              position: 'relative',
              zIndex: 1,
              marginTop: 'var(--space-2xl)',
            }}
            id="add-new-student-btn"
          >
            ➕ Add New Student
          </button>
        )}

        {/* Status bar */}
        <div style={{
          position: 'absolute',
          bottom: 'var(--space-lg)',
          left: '50%',
          transform: 'translateX(-50%)',
          fontSize: '0.72rem',
          color: 'var(--text-muted)',
          textAlign: 'center',
        }}>
          {view === 'result' && (
            <span>Auto-returning to scanner in 10 seconds…</span>
          )}
          {view === 'scan' && (
            <span>General Entry Portal • ESP32 Fingerprint Scanner</span>
          )}
        </div>
      </div>
    </div>
  );
}
