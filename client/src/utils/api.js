const API_BASE = '/api';

async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const config = {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  };

  if (config.body && typeof config.body === 'object') {
    config.body = JSON.stringify(config.body);
  }

  const res = await fetch(url, config);
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }

  return data;
}

const api = {
  // Auth / Scan
  scan: (biometricId) => request('/auth/scan', { method: 'POST', body: { biometricId } }),
  logout: (studentId) => request('/auth/logout', { method: 'POST', body: { studentId } }),

  // Admin
  verifyAdminPassword: (password) =>
    request('/admin/verify-password', { method: 'POST', body: { password } }),

  // Students
  getStudents: (search = '') => request(`/students?search=${encodeURIComponent(search)}`),
  getStudent: (id) => request(`/students/${id}`),
  registerStudent: (data) =>
    request('/students', { method: 'POST', body: data }),
  updateStudent: (id, data) =>
    request(`/students/${id}`, { method: 'PUT', body: data }),

  // Attendance
  getAttendance: (filters = {}) => {
    const params = new URLSearchParams(filters).toString();
    return request(`/attendance?${params}`);
  },
  getPresent: () => request('/attendance/present'),
  getStudentAttendance: (studentId) => request(`/attendance/student/${studentId}`),

  // Workstations
  getWorkstations: () => request('/workstations'),

  // Feedback
  submitFeedback: (data) => request('/feedback', { method: 'POST', body: data }),
  getAllFeedback: () => request('/feedback'),
  getStudentFeedback: (studentId) => request(`/feedback/${studentId}`),
};

export default api;
