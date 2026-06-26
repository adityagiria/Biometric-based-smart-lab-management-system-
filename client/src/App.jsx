import React, { useState, useEffect, useCallback } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import AdminPortal from './pages/AdminPortal';
import StudentPortal from './pages/StudentPortal';
import ScanSimulator from './components/ScanSimulator';
import StudentCard from './components/StudentCard';
import EnrollmentForm from './components/EnrollmentForm';
import Lightfall from './components/Lightfall';
import Galaxy from './components/Galaxy';
import api from './utils/api';

/* ═══════════════════════════════════════════
   Landing Page — General Entry Portal Only
   ═══════════════════════════════════════════ */
function Landing() {
  const navigate = useNavigate();

  // ── Gate Display State ──
  const [gateView, setGateView] = useState('scan'); // 'scan' | 'result' | 'enroll'
  const [scanResult, setScanResult] = useState(null);
  const [gateError, setGateError] = useState('');

  // Auto-reset gate display after 10 seconds
  useEffect(() => {
    if (gateView === 'result') {
      const timer = setTimeout(() => {
        setGateView('scan');
        setScanResult(null);
      }, 10000);
      return () => clearTimeout(timer);
    }
  }, [gateView]);

  // ── Gate Handlers ──
  const handleScanResult = useCallback((result) => {
    setScanResult(result);
    setGateError('');
    setGateView('result');
  }, []);

  const handleScanError = useCallback((msg) => {
    setGateError(msg);
    setScanResult(null);
  }, []);

  const handleEnrollComplete = useCallback(() => {
    setGateView('scan');
    setGateError('');
    setScanResult(null);
    alert('Student registered successfully! They can now scan their fingerprint.');
  }, []);

  return (
    <div className="landing" style={{ position: 'relative', overflow: 'hidden' }}>
      {/* ── Interactive Cosmic Galaxy Background ── */}
      <Galaxy
        mouseRepulsion
        mouseInteraction
        density={1}
        glowIntensity={0.3}
        saturation={1.0}
        hueShift={220}
        twinkleIntensity={0.3}
        rotationSpeed={0.1}
        repulsionStrength={2}
        autoCenterRepulsion={0}
        starSpeed={0.5}
        speed={1}
      />

      <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', minHeight: '100vh', width: '100%' }}>
        {/* ── Top Bar ── */}
        <div style={{
          display: 'flex',
          justifyContent: 'flex-end',
          padding: 'var(--space-md) var(--space-xl)',
          position: 'absolute',
          top: 0,
          right: 0,
          zIndex: 10
        }}>
          <button
            className="btn btn-primary"
            onClick={() => navigate('/login')}
            style={{
              boxShadow: '0 4px 15px rgba(102, 126, 234, 0.25)',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
            id="go-to-login-btn"
          >
            🔐 Portal Login
          </button>
        </div>

        {/* ── Header ── */}
        <div className="landing-header" style={{ marginTop: 'var(--space-xl)' }}>
          <h1 className="landing-title">
            🔬 <span className="gradient-text">Biometric Smart Lab</span> Management System
          </h1>
          <p className="landing-subtitle">
            Fingerprint-based attendance, workstation allocation & real-time lab monitoring
          </p>
        </div>

        {/* ── Center Body ── */}
        <div className="landing-body" style={{ gridTemplateColumns: '1fr', display: 'flex', justifyContent: 'center', flex: 1, alignItems: 'center' }}>
          {/* ═══ LEFT/CENTER: General Entry Portal ═══ */}
          <div className="landing-gate" style={{ width: '100%', maxWidth: '500px' }}>
            <p className="section-label">🚪 General Entry Portal</p>

            {gateError && (
              <div className="alert alert-error" style={{
                position: 'relative', zIndex: 1, maxWidth: '360px', textAlign: 'center', marginBottom: 'var(--space-md)',
              }}>
                {gateError}
              </div>
            )}

            {gateView === 'scan' && (
              <>
                <ScanSimulator onResult={handleScanResult} onError={handleScanError} />
                <button
                  className="btn btn-ghost"
                  onClick={() => setGateView('enroll')}
                  style={{ position: 'relative', zIndex: 1, marginTop: 'var(--space-lg)' }}
                  id="add-new-student-btn"
                >
                  ➕ Add New Student
                </button>
              </>
            )}

            {gateView === 'result' && scanResult && (
              <>
                <StudentCard
                  student={scanResult.student}
                  workstation={scanResult.workstation}
                  onDismiss={() => { setGateView('scan'); setScanResult(null); }}
                />
                <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 'var(--space-md)', position: 'relative', zIndex: 1 }}>
                  Auto-returning to scanner in 10 seconds…
                </p>
              </>
            )}

            {gateView === 'enroll' && (
              <EnrollmentForm
                onRegistered={handleEnrollComplete}
                onCancel={() => setGateView('scan')}
              />
            )}
          </div>
        </div>

        {/* ── Footer ── */}
        <div className="landing-footer">
          ESP32 + Fingerprint Sensor • Node.js + Express • MongoDB + MySQL • React
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   Dedicated Login Page Component
   ═══════════════════════════════════════════ */
function LoginPortal() {
  const navigate = useNavigate();
  const [loginTab, setLoginTab] = useState('admin'); // 'admin' | 'student'
  const [adminPassword, setAdminPassword] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      await api.verifyAdminPassword(adminPassword);
      navigate('/admin', { state: { authenticated: true } });
    } catch (err) {
      setLoginError(err.message);
    } finally {
      setLoginLoading(false);
    }
  };

  const handleStudentLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      const students = await api.getStudents(rollNumber);
      const found = students.find(
        (s) => s.rollNumber.toLowerCase() === rollNumber.toLowerCase()
      );
      if (!found) {
        setLoginError('Roll number not found. Please check and try again.');
        setLoginLoading(false);
        return;
      }
      navigate('/student', { state: { student: found } });
    } catch (err) {
      setLoginError(err.message);
    } finally {
      setLoginLoading(false);
    }
  };

  return (
    <div className="login-page" style={{ position: 'relative', overflow: 'hidden' }}>
      {/* ── Interactive WebGL Background ── */}
      <Lightfall
        colors={['#A6C8FF', '#5227FF', '#FF9FFC']}
        backgroundColor="#000000"
        speed={0.5}
        streakCount={2}
        streakWidth={1}
        streakLength={1}
        glow={1}
        density={0.6}
        twinkle={1}
        zoom={3}
        backgroundGlow={0.5}
        opacity={1}
        mouseInteraction
        mouseStrength={0.5}
        mouseRadius={1}
      />

      <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', minHeight: '100vh', width: '100%', justifyContent: 'center', alignItems: 'center' }}>
        {/* ── Header ── */}
        <div className="landing-header">
          <h1 className="landing-title">
            🔬 <span className="gradient-text">Biometric Smart Lab</span> Portal
          </h1>
          <p className="landing-subtitle">
            Sign in to access your customized dashboard
          </p>
        </div>

        {/* ── Login Card ── */}
        <div className="landing-login" style={{ padding: 0 }}>
          <div className="glass-card glass-card--static login-card">
            <h2>🔐 Portal Login</h2>

            {/* Toggle Tabs */}
            <div className="login-tabs">
              <button
                className={`login-tab ${loginTab === 'admin' ? 'active' : ''}`}
                onClick={() => { setLoginTab('admin'); setLoginError(''); }}
                id="tab-admin-login"
              >
                ⚙️ Admin
              </button>
              <button
                className={`login-tab ${loginTab === 'student' ? 'active student-tab' : ''}`}
                onClick={() => { setLoginTab('student'); setLoginError(''); }}
                id="tab-student-login"
              >
                🎓 Student
              </button>
            </div>

            {loginError && <div className="alert alert-error">{loginError}</div>}

            {/* ── Admin Login Form ── */}
            {loginTab === 'admin' && (
              <div className="login-form-area" key="admin-form">
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: 'var(--space-lg)', textAlign: 'center' }}>
                  Enter the admin password to access the faculty dashboard
                </p>
                <form onSubmit={handleAdminLogin}>
                  <div className="form-group" style={{ marginBottom: 'var(--space-lg)' }}>
                    <label className="form-label" htmlFor="admin-login-password">Admin Password</label>
                    <input
                      id="admin-login-password"
                      className="input"
                      type="password"
                      placeholder="Enter admin password"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      autoComplete="current-password"
                      autoFocus
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn btn-primary btn-lg"
                    disabled={loginLoading}
                    style={{ width: '100%' }}
                    id="admin-login-btn"
                  >
                    {loginLoading ? 'Verifying…' : '⚙️ Access Admin Dashboard'}
                  </button>
                </form>
              </div>
            )}

            {/* ── Student Login Form ── */}
            {loginTab === 'student' && (
              <div className="login-form-area" key="student-form">
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: 'var(--space-lg)', textAlign: 'center' }}>
                  Enter your roll number to view your personal dashboard
                </p>
                <form onSubmit={handleStudentLogin}>
                  <div className="form-group" style={{ marginBottom: 'var(--space-lg)' }}>
                    <label className="form-label" htmlFor="student-login-roll">Roll Number</label>
                    <input
                      id="student-login-roll"
                      className="input"
                      placeholder="e.g. CSE-2024-042"
                      value={rollNumber}
                      onChange={(e) => setRollNumber(e.target.value)}
                      autoFocus
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn btn-primary btn-lg"
                    disabled={loginLoading}
                    style={{ width: '100%', background: 'var(--gradient-warm)' }}
                    id="student-login-btn"
                  >
                    {loginLoading ? 'Logging in…' : '🎓 Access Student Dashboard'}
                  </button>
                </form>
              </div>
            )}

            <button
              type="button"
              className="btn btn-ghost btn-md"
              onClick={() => navigate('/')}
              style={{ width: '100%', marginTop: 'var(--space-md)' }}
              id="back-to-gate-btn"
            >
              🏠 Back to Entry Portal
            </button>
          </div>
        </div>

        {/* ── Footer ── */}
        <div className="landing-footer" style={{ marginTop: 'var(--space-2xl)' }}>
          ESP32 + Fingerprint Sensor • Node.js + Express • MongoDB + MySQL • React
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════
   App Router
   ═══════════════════════ */
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<LoginPortal />} />
      <Route path="/admin" element={<AdminPortal />} />
      <Route path="/student" element={<StudentPortal />} />
    </Routes>
  );
}
