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
  
  let data = {};
  const contentType = res.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    try {
      data = await res.json();
    } catch (e) {
      console.error('Error parsing JSON:', e);
      data = { error: 'Invalid JSON response from server' };
    }
  } else {
    const text = await res.text();
    data = { error: text || `Request failed with status ${res.status}` };
  }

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

  // ESP32 Enrollment Bridge
  startEnrollment: (data) =>
    request('/esp/enroll/start', { method: 'POST', body: data }),
  pollEnrollStatus: () => request('/esp/enroll/status'),
  cancelEnrollment: () =>
    request('/esp/enroll/cancel', { method: 'POST', body: {} }),

  // Gate Display — real-time scan polling
  pollLastScan: () => request('/esp/last-scan'),
  clearLastScan: () =>
    request('/esp/last-scan/clear', { method: 'POST', body: {} }),
};

export default api;
