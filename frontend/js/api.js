const API_BASE_URL = 'http://localhost:5000/api';

// Helper function to get auth token
function getAuthToken() {
  return localStorage.getItem('token');
}

// Helper function to make authenticated requests
async function apiRequest(endpoint, options = {}) {
  const token = getAuthToken();
  
  const config = {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
  };

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Something went wrong');
    }

    return data;
  } catch (error) {
    console.error('API Error:', error);
    throw error;
  }
}

// Auth API
const authAPI = {
  signup: (userData) => apiRequest('/auth/signup', {
    method: 'POST',
    body: JSON.stringify(userData),
  }),

  login: (credentials) => apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  }),
};

// Clients API
const clientsAPI = {
  getAll: () => apiRequest('/clients'),
  
  getById: (id) => apiRequest(`/clients/${id}`),
  
  create: (clientData) => apiRequest('/clients', {
    method: 'POST',
    body: JSON.stringify(clientData),
  }),
  
  update: (id, clientData) => apiRequest(`/clients/${id}`, {
    method: 'PUT',
    body: JSON.stringify(clientData),
  }),
  
  delete: (id) => apiRequest(`/clients/${id}`, {
    method: 'DELETE',
  }),
  
  search: (query) => apiRequest(`/clients/search?query=${encodeURIComponent(query)}`),
};

// Quotations API
const quotationsAPI = {
  getAll: () => apiRequest('/quotations'),
  
  getById: (id) => apiRequest(`/quotations/${id}`),
  
  create: (quotationData) => apiRequest('/quotations', {
    method: 'POST',
    body: JSON.stringify(quotationData),
  }),
  
  update: (id, quotationData) => apiRequest(`/quotations/${id}`, {
    method: 'PUT',
    body: JSON.stringify(quotationData),
  }),
  
  delete: (id) => apiRequest(`/quotations/${id}`, {
    method: 'DELETE',
  }),
};

// Invoices API
const invoicesAPI = {
  getAll: () => apiRequest('/invoices'),
  
  getById: (id) => apiRequest(`/invoices/${id}`),
  
  create: (invoiceData) => apiRequest('/invoices', {
    method: 'POST',
    body: JSON.stringify(invoiceData),
  }),
  
  updateStatus: (id, status) => apiRequest(`/invoices/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ status }),
  }),
  
  delete: (id) => apiRequest(`/invoices/${id}`, {
    method: 'DELETE',
  }),
};

// Payments API
const paymentsAPI = {
  add: (paymentData) => apiRequest('/payments', {
    method: 'POST',
    body: JSON.stringify(paymentData),
  }),
  
  getHistory: () => apiRequest('/payments'),
  
  delete: (id) => apiRequest(`/payments/${id}`, {
    method: 'DELETE',
  }),
};

// Reports API
const reportsAPI = {
  getDashboardStats: () => apiRequest('/reports/dashboard'),
  
  getRevenue: () => apiRequest('/reports/revenue'),
  
  getClients: () => apiRequest('/reports/clients'),
  
  getInvoices: (status) => {
    const query = status ? `?status=${encodeURIComponent(status)}` : '';
    return apiRequest(`/reports/invoices${query}`);
  },
};

// Settings API
const settingsAPI = {
  getProfile: () => apiRequest('/settings/profile'),
  
  updateProfile: (profileData) => apiRequest('/settings/profile', {
    method: 'PUT',
    body: JSON.stringify(profileData),
  }),
  
  changePassword: (passwordData) => apiRequest('/settings/change-password', {
    method: 'POST',
    body: JSON.stringify(passwordData),
  }),
  
  getCompany: () => apiRequest('/settings/company'),
  
  updateCompany: (companyData) => apiRequest('/settings/company', {
    method: 'PUT',
    body: JSON.stringify(companyData),
  }),
};
