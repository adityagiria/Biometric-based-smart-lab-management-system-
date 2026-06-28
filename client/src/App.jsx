import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import AdminPortal from './pages/AdminPortal';
import StudentPortal from './pages/StudentPortal';
import StudentCard from './components/StudentCard';
import EnrollmentForm from './components/EnrollmentForm';
import PrismaticBurst from './components/PrismaticBurst';
import Galaxy from './components/Galaxy';
import api from './utils/api';

/* ═══════════════════════════════════════════
   Landing Page — Real-Time Gate Display
   (Polls ESP32 scan results from backend)
   ═══════════════════════════════════════════ */
function Landing() {
  const navigate = useNavigate();

  // ── Gate Display State ──
  const [gateView, setGateView] = useState('waiting'); // 'waiting' | 'result' | 'logout' | 'enroll'
  const [scanResult, setScanResult] = useState(null);
  const [gateError, setGateError] = useState('');
  const pollRef = useRef(null);
  const lastSeenTimestamp = useRef(0);

  // ── Poll for ESP32 scan results every 1.5s ──
  useEffect(() => {
    function startPolling() {
      pollRef.current = setInterval(async () => {
        try {
          const data = await api.pollLastScan();
          if (data.hasScan && data.timestamp > lastSeenTimestamp.current) {
            lastSeenTimestamp.current = data.timestamp;
            setGateError('');

            if (data.action === 'login') {
              setScanResult(data);
              setGateView('result');
            } else if (data.action === 'logout') {
              setScanResult(data);
              setGateView('logout');
            }

            // Clear the backend so it doesn't re-display
            api.clearLastScan().catch(() => {});

            // Auto-reset to waiting after 10 seconds
            setTimeout(() => {
              setGateView('waiting');
              setScanResult(null);
            }, 10000);
          }
        } catch {
          // Backend not reachable — keep polling silently
        }
      }, 1500);
    }

    startPolling();
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  // Pause polling while in enroll view
  useEffect(() => {
    if (gateView === 'enroll') {
      if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
    } else if (!pollRef.current) {
      pollRef.current = setInterval(async () => {
        try {
          const data = await api.pollLastScan();
          if (data.hasScan && data.timestamp > lastSeenTimestamp.current) {
            lastSeenTimestamp.current = data.timestamp;
            setGateError('');
            if (data.action === 'login') {
              setScanResult(data);
              setGateView('result');
            } else if (data.action === 'logout') {
              setScanResult(data);
              setGateView('logout');
            }
            api.clearLastScan().catch(() => {});
            setTimeout(() => {
              setGateView('waiting');
              setScanResult(null);
            }, 10000);
          }
        } catch {}
      }, 1500);
    }
  }, [gateView]);

  const handleEnrollComplete = useCallback(() => {
    setGateView('waiting');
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
        saturation={0.0}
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
            Portal Login
          </button>
        </div>

        {/* ── Header ── */}
        <div className="landing-header" style={{ marginTop: 'var(--space-xl)' }}>
          <h1 className="landing-title">
            <span className="gradient-text">Biometric Smart Lab</span> Management System
          </h1>
          <p className="landing-subtitle">
            Fingerprint-based attendance, workstation allocation & real-time lab monitoring
          </p>
        </div>

        {/* ── Center Body ── */}
        <div className="landing-body" style={{ gridTemplateColumns: '1fr', display: 'flex', justifyContent: 'center', flex: 1, alignItems: 'center' }}>
          {/* ═══ General Entry Portal ═══ */}
          <div className="landing-gate" style={{ width: '100%', maxWidth: '500px' }}>
            <p className="section-label">General Entry Portal</p>

            {gateError && (
              <div className="alert alert-error" style={{
                position: 'relative', zIndex: 1, maxWidth: '360px', textAlign: 'center', marginBottom: 'var(--space-md)',
              }}>
                {gateError}
              </div>
            )}

            {/* ── WAITING: Pulsing fingerprint icon ── */}
            {gateView === 'waiting' && (
              <div className="scan-area">
                <div className="scan-btn" style={{ cursor: 'default', position: 'relative' }}>
                  <img src="/fingerprint.svg" alt="Fingerprint Scanner" className="fingerprint-scan-img" style={{ animation: 'pulse 2.5s infinite ease-in-out' }} />
                </div>
                <p className="scan-label" style={{ letterSpacing: '0.15em', fontWeight: 700 }}>
                  Waiting for fingerprint scan...
                </p>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: 'var(--space-sm)', textAlign: 'center' }}>
                  Place your finger on the sensor to check in
                </p>

                <button
                  className="btn btn-ghost"
                  onClick={() => setGateView('enroll')}
                  style={{ position: 'relative', zIndex: 1, marginTop: 'var(--space-xl)' }}
                  id="add-new-student-btn"
                >
                  Add New Student
                </button>
              </div>
            )}

            {/* ── RESULT: Student scanned in ── */}
            {gateView === 'result' && scanResult && (
              <>
                <StudentCard
                  student={scanResult.student}
                  workstation={scanResult.workstation}
                  onDismiss={() => { setGateView('waiting'); setScanResult(null); }}
                />
                {scanResult.alreadyPresent && (
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: 'var(--space-sm)', position: 'relative', zIndex: 1, textAlign: 'center' }}>
                    Already checked in
                  </p>
                )}
                <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 'var(--space-md)', position: 'relative', zIndex: 1 }}>
                  Auto-returning to scanner in 10 seconds…
                </p>
              </>
            )}

            {/* ── LOGOUT: Student scanned out ── */}
            {gateView === 'logout' && scanResult && (
              <div className="glass-card" style={{ textAlign: 'center', padding: 'var(--space-xl)', position: 'relative', zIndex: 1 }}>
                <div style={{ fontSize: '3rem', marginBottom: 'var(--space-md)' }}>👋</div>
                <h2 style={{ marginBottom: 'var(--space-sm)', color: 'var(--text-primary)' }}>
                  Goodbye, {scanResult.student.name}!
                </h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  {scanResult.student.rollNumber} — Checked out successfully
                </p>
                <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 'var(--space-lg)' }}>
                  Auto-returning to scanner in 10 seconds…
                </p>
              </div>
            )}

            {/* ── ENROLL: Registration form ── */}
            {gateView === 'enroll' && (
              <EnrollmentForm
                onRegistered={handleEnrollComplete}
                onCancel={() => setGateView('waiting')}
              />
            )}
          </div>
        </div>

        {/* ── Footer ── */}
        <div className="landing-footer">
          ESP32 + R307 Fingerprint Sensor • Node.js + Express • MongoDB + MySQL • React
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
      <PrismaticBurst
        animationType="rotate3d"
        intensity={2}
        speed={0.5}
        distort={0}
        paused={false}
        offset={{ x: 0, y: 0 }}
        hoverDampness={0.25}
        rayCount={0}
        mixBlendMode="lighten"
        colors={['#800000', '#ffffff', '#800000', '#ffffff']}
        color0="#800000"
        color1="#ffffff"
        color2="#800000"
      />

      <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', minHeight: '100vh', width: '100%', justifyContent: 'center', alignItems: 'center' }}>
        {/* ── Top Bar ── */}
        <div style={{
          display: 'flex',
          justifyContent: 'flex-start',
          padding: 'var(--space-md) var(--space-xl)',
          position: 'absolute',
          top: 0,
          left: 0,
          zIndex: 10
        }}>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => navigate('/')}
            style={{
              fontWeight: 600,
              boxShadow: '0 2px 10px rgba(0,0,0,0.2)',
            }}
            id="back-to-home-btn"
          >
            Back to Home
          </button>
        </div>
        {/* ── Header ── */}
        <div className="landing-header">
          <h1 className="landing-title">
            <span className="gradient-text">Biometric Smart Lab</span> Portal
          </h1>
          <p className="landing-subtitle">
            Sign in to access your customized dashboard
          </p>
        </div>

        {/* ── Login Card ── */}
        <div className="landing-login" style={{ padding: 0 }}>
          <div className="glass-card glass-card--static login-card">
            <h2>Portal Login</h2>

            {/* Toggle Tabs */}
            <div className="login-tabs">
              <button
                className={`login-tab ${loginTab === 'admin' ? 'active' : ''}`}
                onClick={() => { setLoginTab('admin'); setLoginError(''); }}
                id="tab-admin-login"
              >
                Admin
              </button>
              <button
                className={`login-tab ${loginTab === 'student' ? 'active student-tab' : ''}`}
                onClick={() => { setLoginTab('student'); setLoginError(''); }}
                id="tab-student-login"
              >
                Student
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
                    {loginLoading ? 'Verifying…' : 'Access Admin Dashboard'}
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
                    {loginLoading ? 'Logging in…' : 'Access Student Dashboard'}
                  </button>
                </form>
              </div>
            )}

            <button
              type="button"
              className="btn btn-ghost btn-md"
              onClick={() => navigate('/')}
              style={{ width: '100%', marginTop: 'var(--space-md)' }}
              id="back-to-home-link-btn"
            >
              Back to Home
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
