import React, { useState, useEffect } from 'react';
import api from '../utils/api';

export default function StudentDirectory() {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchStudents = async () => {
    try {
      const data = await api.getStudents(search);
      setStudents(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchStudents, 300);
    return () => clearTimeout(timer);
  }, [search]);

  return (
    <div>
      <div style={{ marginBottom: 'var(--space-lg)' }}>
        <input
          className="input"
          placeholder="🔍 Search by name or roll number…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          id="student-directory-search"
        />
      </div>

      {loading ? (
        <div className="loader-center"><div className="loader" /></div>
      ) : students.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">👤</div>
          <p>No students found</p>
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Roll Number</th>
                <th>Email</th>
                <th>Biometric ID</th>
                <th>Registered</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s._id}>
                  <td style={{ fontWeight: 600 }}>{s.name}</td>
                  <td><code style={{ color: 'var(--accent-purple)' }}>{s.rollNumber}</code></td>
                  <td style={{ color: 'var(--text-secondary)' }}>{s.email}</td>
                  <td><span className="badge badge-blue">{s.biometricId}</span></td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                    {new Date(s.registeredAt).toLocaleDateString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
