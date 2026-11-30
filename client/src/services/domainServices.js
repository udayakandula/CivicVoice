import { apiRequest } from './api.js';

export const authService = {
  register: (payload) => apiRequest('/auth/register', { method: 'POST', body: payload }),
  login: (payload) => apiRequest('/auth/login', { method: 'POST', body: payload }),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),
  me: () => apiRequest('/auth/me'),
  updatePreferences: (payload) => apiRequest('/auth/me', { method: 'PATCH', body: payload }),
  deleteAccount: () => apiRequest('/auth/me', { method: 'DELETE' }),
};

export const voiceService = {
  getCapabilities: () => apiRequest('/voice/capabilities'),
  processIntent: (payload) => apiRequest('/voice/process', { method: 'POST', body: payload }),
  transcribeAudio: (formData) =>
    apiRequest('/voice/transcribe', { method: 'POST', body: formData }),
  speakText: (payload) => apiRequest('/voice/speak', { method: 'POST', body: payload }),
};

export const complaintService = {
  create: (payload) => apiRequest('/complaints', { method: 'POST', body: payload }),
  getMine: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    ).toString();
    return apiRequest(`/complaints/my${qs ? `?${qs}` : ''}`);
  },
  getNearby: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    ).toString();
    return apiRequest(`/complaints/nearby${qs ? `?${qs}` : ''}`);
  },
  getById: (id) => apiRequest(`/complaints/${encodeURIComponent(id)}`),
  reopen: (id, reason) =>
    apiRequest(`/complaints/${encodeURIComponent(id)}/reopen`, {
      method: 'POST',
      body: { reason },
    }),
};

export const uploadService = {
  uploadImage: (file) => {
    const fd = new FormData();
    fd.append('image', file);
    return apiRequest('/uploads', { method: 'POST', body: fd });
  },
};

export const civicDataService = {
  getDepartments: () => apiRequest('/departments'),
  getFacilities: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    ).toString();
    return apiRequest(`/facilities${qs ? `?${qs}` : ''}`);
  },
  getTransportRoutes: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    ).toString();
    return apiRequest(`/transport/routes${qs ? `?${qs}` : ''}`);
  },
  getTransportStops: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    ).toString();
    return apiRequest(`/transport/stops${qs ? `?${qs}` : ''}`);
  },
  getWaterSchedules: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    ).toString();
    return apiRequest(`/water/schedules${qs ? `?${qs}` : ''}`);
  },
};

export const notificationService = {
  list: () => apiRequest('/notifications'),
  markRead: (id) => apiRequest(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllRead: () => apiRequest('/notifications/read-all', { method: 'PATCH' }),
};

export const adminService = {
  listComplaints: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    ).toString();
    return apiRequest(`/admin/complaints${qs ? `?${qs}` : ''}`);
  },
  updateComplaint: (id, payload) =>
    apiRequest(`/admin/complaints/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: payload,
    }),
  assignComplaint: (id, payload) =>
    apiRequest(`/admin/complaints/${encodeURIComponent(id)}/assign`, {
      method: 'PATCH',
      body: payload,
    }),
  getAnalytics: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    ).toString();
    return apiRequest(`/admin/analytics${qs ? `?${qs}` : ''}`);
  },
  getAuditLogs: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    ).toString();
    return apiRequest(`/admin/audit-logs${qs ? `?${qs}` : ''}`);
  },
  listStaff: (department) =>
    apiRequest(`/admin/staff${department ? `?department=${department}` : ''}`),
  createStaff: (payload) => apiRequest('/admin/staff', { method: 'POST', body: payload }),
  updateStaff: (id, payload) =>
    apiRequest(`/admin/staff/${id}`, { method: 'PATCH', body: payload }),
  createDepartment: (payload) => apiRequest('/departments', { method: 'POST', body: payload }),
  updateDepartment: (id, payload) =>
    apiRequest(`/departments/${id}`, { method: 'PATCH', body: payload }),
  deleteDepartment: (id) => apiRequest(`/departments/${id}`, { method: 'DELETE' }),
  createFacility: (payload) => apiRequest('/facilities', { method: 'POST', body: payload }),
  updateFacility: (id, payload) =>
    apiRequest(`/facilities/${id}`, { method: 'PATCH', body: payload }),
  deleteFacility: (id) => apiRequest(`/facilities/${id}`, { method: 'DELETE' }),
  createTransportRoute: (payload) =>
    apiRequest('/transport/routes', { method: 'POST', body: payload }),
  deleteTransportRoute: (id) =>
    apiRequest(`/transport/routes/${id}`, { method: 'DELETE' }),
  createWaterSchedule: (payload) =>
    apiRequest('/water/schedules', { method: 'POST', body: payload }),
  deleteWaterSchedule: (id) =>
    apiRequest(`/water/schedules/${id}`, { method: 'DELETE' }),
  getHealth: () => apiRequest('/health'),
};
