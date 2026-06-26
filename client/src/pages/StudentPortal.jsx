import React, { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import StatsCard from '../components/StatsCard';
import AttendanceTable from '../components/AttendanceTable';
import FeedbackInbox from '../components/FeedbackInbox';
import api from '../utils/api';

export default function StudentPortal() {
  const location = useLocation();
  const navigate = useNavigate();
  const preAuthStudent = location.state?.student || null;

  const [loggedIn, setLoggedIn] = useState(!!preAuthStudent);
  const [rollNumber, setRollNumber] = useState(preAuthStudent?.rollNumber || '');
  const [student, setStudent] = useState(preAuthStudent);
  const [attendance, setAttendance] = useState([]);
  const [feedback, setFeedback] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');

  // Fetch data on pre-authenticated login
  useEffect(() => {
    if (preAuthStudent) {
      Promise.all([
        api.getStudentAttendance(preAuthStudent._id).catch(() => []),
        api.getStudentFeedback(preAuthStudent._id).catch(() => []),
      ]).then(([att, fb]) => {
        setAttendance(att);
        setFeedback(fb);
      });
    }
  }, [preAuthStudent]);

  // Edit profile state
  const [editMode, setEditMode] = useState(false);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');



  const refreshData = useCallback(async () => {
    if (!student) return;
    try {
      const [att, fb] = await Promise.all([
        api.getStudentAttendance(student._id).catch(() => []),
        api.getStudentFeedback(student._id).catch(() => []),
      ]);
      setAttendance(att);
      setFeedback(fb);
    } catch (err) {
      console.error(err);
    }
  }, [student]);

  useEffect(() => {
    if (loggedIn) {
      const interval = setInterval(refreshData, 30000);
      return () => clearInterval(interval);
    }
  }, [loggedIn, refreshData]);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      const updated = await api.updateStudent(student._id, {
        name: editName,
        email: editEmail,
      });
      setStudent(updated.student);
      setEditMode(false);
    } catch (err) {
      setError(err.message);
    }
  };

  const totalSessions = attendance.length;
  const totalHours = attendance.reduce((sum, log) => {
    if (log.login_time && log.logout_time) {
      const diff = new Date(log.logout_time) - new Date(log.login_time);
      return sum + diff / (1000 * 60 * 60);
    }
    return sum;
  }, 0);

  useEffect(() => {
    if (!loggedIn) {
      navigate('/login');
    }
  }, [loggedIn, navigate]);

  // Login Screen Redirecting
  if (!loggedIn) {
    return null;
  }

  // Dashboard
  const STUDENT_TABS = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'attendance', label: 'Attendance', icon: '📋' },
    { id: 'feedback', label: 'Feedback Inbox', icon: '💬' },
    { id: 'profile', label: 'Profile', icon: '👤' },
  ];

  return (
    <div>
      <Navbar title={`Student Portal — ${student.name}`} />

      <div className="admin-layout">
        <aside className="sidebar">
          <div className="sidebar-brand">
            <h2>🎓 {student.name}</h2>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px' }}>
              {student.rollNumber}
            </p>
          </div>
          <ul className="sidebar-nav">
            {STUDENT_TABS.map((tab) => (
              <li key={tab.id}>
                <button
                  className={`sidebar-link ${activeTab === tab.id ? 'active' : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                  id={`student-tab-${tab.id}`}
                >
                  <span className="icon">{tab.icon}</span>
                  {tab.label}
                </button>
              </li>
            ))}
            <li>
              <button
                className="sidebar-link"
                onClick={() => {
                  setLoggedIn(false);
                  setStudent(null);
                  setRollNumber('');
                  navigate('/');
                }}
                style={{ marginTop: 'var(--space-xl)', color: 'var(--accent-red)' }}
              >
                <span className="icon">🚪</span>
                Logout
              </button>
            </li>
          </ul>
        </aside>

        <main className="admin-content">
          {/* ─── DASHBOARD ─── */}
          {activeTab === 'dashboard' && (
            <div>
              <div className="page-header">
                <h1>📊 My Dashboard</h1>
                <p>Overview of your lab activity</p>
              </div>

              <div className="stats-grid">
                <StatsCard
                  icon="📋"
                  label="Total Sessions"
                  value={totalSessions}
                  color="var(--accent-purple)"
                />
                <StatsCard
                  icon="⏱️"
                  label="Total Hours"
                  value={totalHours.toFixed(1)}
                  color="var(--accent-cyan)"
                />
                <StatsCard
                  icon="💬"
                  label="Feedback Received"
                  value={feedback.length}
                  color="var(--accent-orange)"
                />
                <StatsCard
                  icon="🖥️"
                  label="Biometric ID"
                  value={student.biometricId}
                  color="var(--accent-blue)"
                />
              </div>

              {/* Recent Activity */}
              <div className="glass-card glass-card--static" style={{ padding: 'var(--space-lg)' }}>
                <h3 style={{ marginBottom: 'var(--space-lg)' }}>Recent Activity</h3>
                <AttendanceTable logs={attendance.slice(0, 5)} showStudent={false} />
              </div>
            </div>
          )}

          {/* ─── ATTENDANCE ─── */}
          {activeTab === 'attendance' && (
            <div>
              <div className="page-header">
                <h1>📋 Attendance History</h1>
                <p>Your complete lab attendance records</p>
              </div>

              <div className="glass-card glass-card--static" style={{ padding: 'var(--space-lg)' }}>
                <AttendanceTable logs={attendance} showStudent={false} />
              </div>
            </div>
          )}

          {/* ─── FEEDBACK INBOX ─── */}
          {activeTab === 'feedback' && (
            <div>
              <div className="page-header">
                <h1>💬 Feedback Inbox</h1>
                <p>Performance feedback from your lab administrators</p>
              </div>

              <FeedbackInbox feedbackList={feedback} />
            </div>
          )}

          {/* ─── PROFILE ─── */}
          {activeTab === 'profile' && (
            <div>
              <div className="page-header">
                <h1>👤 My Profile</h1>
                <p>View and update your personal information</p>
              </div>

              <div className="glass-card glass-card--static" style={{ padding: 'var(--space-xl)', maxWidth: '500px' }}>
                {!editMode ? (
                  <div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}>
                      <div>
                        <span className="form-label">Full Name</span>
                        <p style={{ fontSize: '1.1rem', fontWeight: 600, marginTop: '4px' }}>{student.name}</p>
                      </div>
                      <div>
                        <span className="form-label">Roll Number</span>
                        <p style={{ fontSize: '1.1rem', marginTop: '4px' }}>
                          <code style={{ color: 'var(--accent-purple)' }}>{student.rollNumber}</code>
                        </p>
                      </div>
                      <div>
                        <span className="form-label">Email</span>
                        <p style={{ fontSize: '1.1rem', marginTop: '4px' }}>{student.email}</p>
                      </div>
                      <div>
                        <span className="form-label">Biometric ID</span>
                        <p style={{ marginTop: '4px' }}>
                          <span className="badge badge-blue">{student.biometricId}</span>
                        </p>
                      </div>
                      <div>
                        <span className="form-label">Registered On</span>
                        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                          {new Date(student.registeredAt).toLocaleDateString('en-IN', {
                            day: '2-digit', month: 'long', year: 'numeric',
                          })}
                        </p>
                      </div>
                    </div>
                    <button
                      className="btn btn-primary"
                      style={{ marginTop: 'var(--space-xl)' }}
                      onClick={() => { setEditMode(true); setEditName(student.name); setEditEmail(student.email); }}
                      id="edit-profile-btn"
                    >
                      ✏️ Edit Profile
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleUpdateProfile}>
                    {error && <div className="alert alert-error">{error}</div>}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
                      <div className="form-group">
                        <label className="form-label" htmlFor="edit-name">Full Name</label>
                        <input
                          id="edit-name"
                          className="input"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label" htmlFor="edit-email">Email</label>
                        <input
                          id="edit-email"
                          className="input"
                          type="email"
                          value={editEmail}
                          onChange={(e) => setEditEmail(e.target.value)}
                        />
                      </div>
                      <div style={{ display: 'flex', gap: 'var(--space-md)', marginTop: 'var(--space-sm)' }}>
                        <button type="button" className="btn btn-ghost" onClick={() => setEditMode(false)}>Cancel</button>
                        <button type="submit" className="btn btn-success" id="save-profile-btn">Save Changes</button>
                      </div>
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
