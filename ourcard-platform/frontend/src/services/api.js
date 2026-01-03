import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor for adding auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for handling errors
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response) {
      // Handle specific status codes
      switch (error.response.status) {
        case 401:
          // Unauthorized - clear auth and redirect to login
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          window.location.href = '/login';
          break;
        
        case 403:
          // Forbidden - redirect to dashboard
          window.location.href = '/dashboard';
          break;
        
        case 404:
          // Not found - show error
          console.error('Resource not found:', error.config.url);
          break;
        
        case 500:
          // Server error
          console.error('Server error:', error.response.data);
          break;
        
        default:
          console.error('API Error:', error.response.data);
      }
    } else if (error.request) {
      // The request was made but no response was received
      console.error('No response received:', error.request);
    } else {
      // Something happened in setting up the request
      console.error('Request setup error:', error.message);
    }
    
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  getProfile: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/change-password', data)
};

// Payments API
export const paymentsAPI = {
  getMethods: () => api.get('/payments/methods'),
  calculateDeposit: (data) => api.post('/payments/calculate', data),
  getLimits: (params) => api.get('/payments/limits', { params }),
  submitDeposit: (formData) => api.post('/payments/deposit', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  getDepositHistory: (params) => api.get('/payments/deposit-history', { params }),
  getTransactions: (params) => api.get('/payments/transactions', { params })
};

// Cards API
export const cardsAPI = {
  createCard: (data) => api.post('/cards/create', data),
  getUserCards: () => api.get('/cards'),
  getCardById: (id) => api.get(`/cards/${id}`),
  topUpCard: (data) => api.post('/cards/topup', data),
  toggleCardStatus: (cardId, data) => api.put(`/cards/${cardId}/status`, data)
};

// Admin API
export const adminAPI = {
  // Dashboard
  getDashboardStats: () => api.get('/admin/dashboard'),
  
  // Users
  getAllUsers: (params) => api.get('/admin/users', { params }),
  updateUser: (id, data) => api.put(`/admin/users/${id}`, data),
  
  // Transactions
  getAllTransactions: (params) => api.get('/admin/transactions', { params }),
  
  // Deposits
  getAllDeposits: (params) => api.get('/admin/deposits', { params }),
  approveDeposit: (id, data) => api.post(`/admin/deposits/${id}/approve`, data),
  rejectDeposit: (id, data) => api.post(`/admin/deposits/${id}/reject`, data),
  
  // Payment Methods
  getPaymentMethods: (params) => api.get('/admin/payment-methods', { params }),
  createPaymentMethod: (data) => api.post('/admin/payment-methods', data),
  updatePaymentMethod: (id, data) => api.put(`/admin/payment-methods/${id}`, data),
  deletePaymentMethod: (id) => api.delete(`/admin/payment-methods/${id}`),
  togglePaymentMethodStatus: (id, data) => api.put(`/admin/payment-methods/${id}/status`, data)
};

// Health check
export const healthCheck = () => api.get('/health');

export default api;