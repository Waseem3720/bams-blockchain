 import axios from 'axios';

// Create axios instance with base configuration
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 seconds
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    // Add any custom headers here (e.g., authentication token)
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response) {
      // Server responded with error
      console.error('API Error:', error.response.data);
    } else if (error.request) {
      // Request made but no response
      console.error('Network Error:', error.request);
    } else {
      // Something else happened
      console.error('Error:', error.message);
    }
    return Promise.reject(error);
  }
);

// ============================================
// DEPARTMENT APIs
// ============================================

export const departmentAPI = {
  // Get all departments
  getAll: (params) => api.get('/departments', { params }),
  
  // Get department by ID
  getById: (id) => api.get(`/departments/${id}`),
  
  // Create department
  create: (data) => api.post('/departments', data),
  
  // Update department
  update: (id, data) => api.put(`/departments/${id}`, data),
  
  // Delete department
  delete: (id, deletedBy) => api.delete(`/departments/${id}`, { data: { deletedBy } }),
  
  // Search departments
  search: (term) => api.get(`/departments/search/${term}`),
  
  // Get blockchain
  getBlockchain: (id) => api.get(`/departments/${id}/blockchain`),
  
  // Validate blockchain
  validate: (id) => api.get(`/departments/${id}/validate`),
  
  // Get history
  getHistory: (id) => api.get(`/departments/${id}/history`),
  
  // Get statistics
  getStats: (id) => api.get(`/departments/${id}/stats`),
};

// ============================================
// CLASS APIs
// ============================================

export const classAPI = {
  // Get all classes
  getAll: (params) => api.get('/classes', { params }),
  
  // Get class by ID
  getById: (id) => api.get(`/classes/${id}`),
  
  // Get classes by department
  getByDepartment: (departmentId, params) => api.get(`/classes/department/${departmentId}`, { params }),
  
  // Create class
  create: (data) => api.post('/classes', data),
  
  // Update class
  update: (id, data) => api.put(`/classes/${id}`, data),
  
  // Delete class
  delete: (id, deletedBy) => api.delete(`/classes/${id}`, { data: { deletedBy } }),
  
  // Search classes
  search: (term, params) => api.get(`/classes/search/${term}`, { params }),
  
  // Get blockchain
  getBlockchain: (id) => api.get(`/classes/${id}/blockchain`),
  
  // Validate blockchain
  validate: (id) => api.get(`/classes/${id}/validate`),
  
  // Get history
  getHistory: (id) => api.get(`/classes/${id}/history`),
  
  // Get statistics
  getStats: (id) => api.get(`/classes/${id}/stats`),
};

// ============================================
// STUDENT APIs
// ============================================

export const studentAPI = {
  // Get all students
  getAll: (params) => api.get('/students', { params }),
  
  // Get student by ID
  getById: (id) => api.get(`/students/${id}`),
  
  // Get students by class
  getByClass: (classId, params) => api.get(`/students/class/${classId}`, { params }),
  
  // Get students by department
  getByDepartment: (departmentId, params) => api.get(`/students/department/${departmentId}`, { params }),
  
  // Create student
  create: (data) => api.post('/students', data),
  
  // Update student
  update: (id, data) => api.put(`/students/${id}`, data),
  
  // Delete student
  delete: (id, deletedBy) => api.delete(`/students/${id}`, { data: { deletedBy } }),
  
  // Search by name
  searchByName: (term, params) => api.get(`/students/search/name/${term}`, { params }),
  
  // Search by roll number
  searchByRoll: (term, params) => api.get(`/students/search/roll/${term}`, { params }),
  
  // Get blockchain
  getBlockchain: (id) => api.get(`/students/${id}/blockchain`),
  
  // Validate blockchain
  validate: (id) => api.get(`/students/${id}/validate`),
  
  // Get history
  getHistory: (id) => api.get(`/students/${id}/history`),
  
  // Get attendance
  getAttendance: (id) => api.get(`/students/${id}/attendance`),
};

// ============================================
// ATTENDANCE APIs
// ============================================

export const attendanceAPI = {
  // Mark single attendance
  mark: (data) => api.post('/attendance/mark', data),
  
  // Mark bulk attendance
  markBulk: (data) => api.post('/attendance/mark-bulk', data),
  
  // Get today's attendance
  getToday: (params) => api.get('/attendance/today', { params }),
  
  // Get recent attendance
  getRecent: (params) => api.get('/attendance/recent', { params }),
  
  // Get student attendance
  getByStudent: (studentId, params) => api.get(`/attendance/student/${studentId}`, { params }),
  
  // Get class attendance
  getByClass: (classId, params) => api.get(`/attendance/class/${classId}`, { params }),
  
  // Get department attendance
  getByDepartment: (departmentId, params) => api.get(`/attendance/department/${departmentId}`, { params }),
  
  // Get by date
  getByDate: (date, params) => api.get(`/attendance/date/${date}`, { params }),
  
  // Get by date range
  getByDateRange: (params) => api.get('/attendance/range', { params }),
  
  // Search attendance
  search: (params) => api.get('/attendance/search', { params }),
  
  // Get class statistics
  getClassStats: (classId, params) => api.get(`/attendance/stats/class/${classId}`, { params }),
  
  // Get department statistics
  getDepartmentStats: (departmentId, params) => api.get(`/attendance/stats/department/${departmentId}`, { params }),
  
  // Verify attendance record
  verify: (attendanceId) => api.get(`/attendance/verify/${attendanceId}`),
};

// ============================================
// UTILITY APIs
// ============================================

export const utilityAPI = {
  // Health check
  healthCheck: () => api.get('/health'),
};

export default api;
