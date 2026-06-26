import React, { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import StatsCard from '../components/StatsCard';
import WorkstationMap from '../components/WorkstationMap';
import AttendanceTable from '../components/AttendanceTable';
import StudentDirectory from '../components/StudentDirectory';
import FeedbackForm from '../components/FeedbackForm';
import FeedbackInbox from '../components/FeedbackInbox';
import api from '../utils/api';

const TABS = [
  { id: 'live', label: 'Live Lab View', icon: '🖥️' },
  { id: 'attendance', label: 'Attendance Log', icon: '📋' },
  { id: 'students', label: 'Student Directory', icon: '👥' },
  { id: 'feedback', label: 'Feedback Manager', icon: '💬' },
  { id: 'reports', label: 'Reports', icon: '📊' },
];

export default function AdminPortal() {
  const location = useLocation();
  const navigate = useNavigate();
  const [authenticated, setAuthenticated] = useState(location.state?.authenticated || false);

  const [activeTab, setActiveTab] = useState('live');
  const [workstations, setWorkstations] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [present, setPresent] = useState([]);
  const [students, setStudents] = useState([]);
  const [allFeedback, setAllFeedback] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [rollFilter, setRollFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [ws, att, pres, studs, fb] = await Promise.all([
        api.getWorkstations().catch(() => []),
        api.getAttendance({ limit: 100 }).catch(() => []),
        api.getPresent().catch(() => []),
        api.getStudents().catch(() => []),
        api.getAllFeedback().catch(() => []),
      ]);
      setWorkstations(ws);
      setAttendance(att);
      setPresent(pres);
      setStudents(studs);
      setAllFeedback(fb);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authenticated) {
      navigate('/login');
      return;
    }
    fetchData();
    // Auto-refresh every 15 seconds
    const interval = setInterval(fetchData, 15000);
    return () => clearInterval(interval);
  }, [authenticated, fetchData, navigate]);

  const handleFilterAttendance = async () => {
    try {
      const filters = {};
      if (rollFilter) filters.rollNumber = rollFilter;
      if (dateFrom) filters.dateFrom = dateFrom;
      if (dateTo) filters.dateTo = dateTo;
      const data = await api.getAttendance(filters);
      setAttendance(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogout = async (studentId) => {
    try {
      await api.logout(studentId);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  if (!authenticated) return null;

  const occupiedCount = workstations.filter((w) => w.status === 'occupied').length;
  const availableCount = workstations.length - occupiedCount;

  return (
    <div>
      <Navbar title="Admin Portal — Dashboard" />

      <div className="admin-layout">
        {/* Sidebar */}
        <aside className="sidebar">
          <div className="sidebar-brand">
            <h2>⚙️ Admin Panel</h2>
          </div>
          <ul className="sidebar-nav">
            {TABS.map((tab) => (
              <li key={tab.id}>
                <button
                  className={`sidebar-link ${activeTab === tab.id ? 'active' : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                  id={`tab-${tab.id}`}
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
                  setAuthenticated(false);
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

        {/* Main Content */}
        <main className="admin-content">
          {loading && (
            <div className="loader-center"><div className="loader" /></div>
          )}

          {!loading && (
            <>
              {/* ─── LIVE LAB VIEW ─── */}
              {activeTab === 'live' && (
                <div>
                  <div className="page-header">
                    <h1>🖥️ Live Lab View</h1>
                    <p>Real-time occupancy and system allocation map</p>
                  </div>

                  <div className="stats-grid">
                    <StatsCard icon="👥" label="Total Students" value={students.length} color="var(--accent-purple)" />
                    <StatsCard icon="✅" label="Present Now" value={present.length} color="var(--accent-green)" />
                    <StatsCard icon="🖥️" label="Available Systems" value={availableCount} color="var(--accent-cyan)" />
                    <StatsCard icon="🔴" label="Occupied Systems" value={occupiedCount} color="var(--accent-red)" />
                  </div>

                  <div className="glass-card glass-card--static" style={{ padding: 'var(--space-lg)' }}>
                    <h3 style={{ marginBottom: 'var(--space-lg)' }}>Workstation Allocation Map</h3>
                    <WorkstationMap workstations={workstations} />
                  </div>

                  {/* Currently Present Students */}
                  {present.length > 0 && (
                    <div className="glass-card glass-card--static" style={{ padding: 'var(--space-lg)', marginTop: 'var(--space-lg)' }}>
                      <h3 style={{ marginBottom: 'var(--space-lg)' }}>Currently Present</h3>
                      <div style={{ overflowX: 'auto' }}>
                        <table className="data-table">
                          <thead>
                            <tr>
                              <th>Student</th>
                              <th>Roll No.</th>
                              <th>System</th>
                              <th>Login Time</th>
                              <th>Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {present.map((p, i) => (
                              <tr key={i}>
                                <td style={{ fontWeight: 600 }}>{p.student_name}</td>
                                <td><code style={{ color: 'var(--accent-purple)' }}>{p.roll_number}</code></td>
                                <td>{p.system_number}</td>
                                <td style={{ color: 'var(--accent-green)' }}>
                                  {new Date(p.login_time).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                                </td>
                                <td>
                                  <button
                                    className="btn btn-danger btn-sm"
                                    onClick={() => handleLogout(p.student_id)}
                                  >
                                    Logout
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ─── ATTENDANCE LOG ─── */}
              {activeTab === 'attendance' && (
                <div>
                  <div className="page-header">
                    <h1>📋 Attendance Log</h1>
                    <p>Filterable table of login/logout times with roll numbers</p>
                  </div>

                  <div className="glass-card glass-card--static" style={{ padding: 'var(--space-lg)', marginBottom: 'var(--space-lg)' }}>
                    <div style={{
                      display: 'flex',
                      gap: 'var(--space-md)',
                      flexWrap: 'wrap',
                      alignItems: 'flex-end',
                    }}>
                      <div className="form-group" style={{ flex: 1, minWidth: '180px' }}>
                        <label className="form-label">Roll Number</label>
                        <input
                          className="input"
                          placeholder="e.g. CSE-2024-042"
                          value={rollFilter}
                          onChange={(e) => setRollFilter(e.target.value)}
                          id="filter-roll"
                        />
                      </div>
                      <div className="form-group" style={{ flex: 1, minWidth: '160px' }}>
                        <label className="form-label">From</label>
                        <input
                          className="input"
                          type="date"
                          value={dateFrom}
                          onChange={(e) => setDateFrom(e.target.value)}
                          id="filter-date-from"
                        />
                      </div>
                      <div className="form-group" style={{ flex: 1, minWidth: '160px' }}>
                        <label className="form-label">To</label>
                        <input
                          className="input"
                          type="date"
                          value={dateTo}
                          onChange={(e) => setDateTo(e.target.value)}
                          id="filter-date-to"
                        />
                      </div>
                      <button className="btn btn-primary" onClick={handleFilterAttendance} id="apply-filters-btn">
                        🔍 Apply Filters
                      </button>
                      <button className="btn btn-ghost" onClick={() => { setRollFilter(''); setDateFrom(''); setDateTo(''); fetchData(); }}>
                        Clear
                      </button>
                    </div>
                  </div>

                  <div className="glass-card glass-card--static" style={{ padding: 'var(--space-lg)' }}>
                    <AttendanceTable logs={attendance} />
                  </div>
                </div>
              )}

              {/* ─── STUDENT DIRECTORY ─── */}
              {activeTab === 'students' && (
                <div>
                  <div className="page-header">
                    <h1>👥 Student Directory</h1>
                    <p>Complete student list with contact details and attendance history</p>
                  </div>

                  <div className="glass-card glass-card--static" style={{ padding: 'var(--space-lg)' }}>
                    <StudentDirectory />
                  </div>
                </div>
              )}

              {/* ─── FEEDBACK MANAGER ─── */}
              {activeTab === 'feedback' && (
                <div>
                  <div className="page-header">
                    <h1>💬 Feedback Manager</h1>
                    <p>Write, review, and track performance feedback sent to students</p>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-lg)' }}>
                    <div className="glass-card glass-card--static" style={{ padding: 'var(--space-lg)' }}>
                      <h3 style={{ marginBottom: 'var(--space-lg)' }}>Submit Feedback</h3>
                      <FeedbackForm students={students} onSubmitted={fetchData} />
                    </div>

                    <div className="glass-card glass-card--static" style={{ padding: 'var(--space-lg)' }}>
                      <h3 style={{ marginBottom: 'var(--space-lg)' }}>Recent Feedback</h3>
                      <FeedbackInbox feedbackList={allFeedback} />
                    </div>
                  </div>
                </div>
              )}

              {/* ─── REPORTS ─── */}
              {activeTab === 'reports' && (
                <div>
                  <div className="page-header">
                    <h1>📊 Reports & Analytics</h1>
                    <p>Summary statistics and exportable reports</p>
                  </div>

                  <div className="stats-grid">
                    <StatsCard icon="👥" label="Total Registered" value={students.length} color="var(--accent-purple)" />
                    <StatsCard icon="📋" label="Total Sessions" value={attendance.length} color="var(--accent-blue)" />
                    <StatsCard icon="💬" label="Feedback Given" value={allFeedback.length} color="var(--accent-orange)" />
                    <StatsCard icon="🖥️" label="Lab Capacity" value={workstations.length} color="var(--accent-cyan)" />
                  </div>

                  <div className="glass-card glass-card--static" style={{ padding: 'var(--space-lg)' }}>
                    <h3 style={{ marginBottom: 'var(--space-lg)' }}>Today's Attendance Summary</h3>
                    {present.length > 0 ? (
                      <>
                        <p style={{ color: 'var(--text-secondary)', marginBottom: 'var(--space-md)' }}>
                          <strong style={{ color: 'var(--accent-green)' }}>{present.length}</strong> students currently in the lab
                        </p>
                        <AttendanceTable logs={present} />
                      </>
                    ) : (
                      <div className="empty-state">
                        <div className="empty-icon">🏫</div>
                        <p>No students in the lab right now</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
