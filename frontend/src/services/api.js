import axios from 'axios'

// Base URL for API calls
// In development: Vite proxy handles /api -> http://localhost:5000
// In production: Set VITE_API_URL in .env
const BASE_URL = import.meta.env.VITE_API_URL || '/api'

// Create axios instance with default config
const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 second timeout (AI responses can be slow)
})

// Request interceptor - adds JWT token to every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor - handles auth errors globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && error.config?.headers?.Authorization) {
      // Token expired - redirect to login
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default api

// ─── Interview API functions ─────────────────────────────────────────────────

export const interviewAPI = {
  generateQuestions: (data) => api.post('/interview/generate-questions', data),
  startSession: (data) => api.post('/interview/start-session', data),
  submitAnswer: (data) => api.post('/interview/submit-answer', data, { timeout: 75000 }),
  completeSession: (sessionId) => api.post(`/interview/complete-session/${sessionId}`),
  getSession: (sessionId) => api.get(`/interview/session/${sessionId}`),
  getSessions: (params) => api.get('/interview/sessions', { params }),
  getTips: () => api.get('/interview/tips'),
}

// ─── Resume API functions ─────────────────────────────────────────────────────

export const resumeAPI = {
  upload: (formData) => api.post('/resume/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 60000, // 60s for file upload + AI analysis
  }),
  list: () => api.get('/resume/list'),
  get: (id) => api.get(`/resume/${id}`),
  delete: (id) => api.delete(`/resume/${id}`),
}

// ─── Analytics API functions ──────────────────────────────────────────────────

export const analyticsAPI = {
  getDashboard: () => api.get('/analytics/dashboard'),
  getSessionReport: (sessionId) => api.get(`/analytics/report/${sessionId}`),
  getAllSessions: (params) => api.get('/analytics/sessions/all', { params }),
}

// ─── Auth API functions ───────────────────────────────────────────────────────

export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.post('/auth/change-password', data),
}
