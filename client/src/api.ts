import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

const tokenKey = 'capsule_token';

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(tokenKey);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function setToken(token: string) {
  localStorage.setItem(tokenKey, token);
}

export function clearToken() {
  localStorage.removeItem(tokenKey);
}

export function getToken() {
  return localStorage.getItem(tokenKey);
}

// Auth
export const auth = {
  guest: () => api.post('/auth/guest').then(r => r.data),
  phoneLogin: (phone: string, nickname?: string) =>
    api.post('/auth/phone/login', { phone, nickname }).then(r => r.data),
  me: () => api.get('/auth/me').then(r => r.data),
};

// Suggestions
export const suggestions = {
  today: () => api.get('/suggestions/today').then(r => r.data),
  open: () => api.post('/suggestions/today/open').then(r => r.data),
};

// Records
export const records = {
  create: (data: FormData) => api.post('/records', data, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }).then(r => r.data),
  list: (params?: { category?: string; page?: number }) =>
    api.get('/records', { params }).then(r => r.data),
  calendar: (month?: string) =>
    api.get('/records/calendar', { params: { month } }).then(r => r.data),
  photos: () => api.get('/records/photos').then(r => r.data),
  get: (id: string) => api.get(`/records/${id}`).then(r => r.data),
  delete: (id: string) => api.delete(`/records/${id}`).then(r => r.data),
};

// Achievements
export const achievements = {
  all: () => api.get('/achievements').then(r => r.data),
  unlocked: () => api.get('/achievements/unlocked').then(r => r.data),
  check: () => api.post('/achievements/check').then(r => r.data),
};

// Reports
export const reports = {
  status: () => api.get('/reports/status').then(r => r.data),
  generate: (type: string, period: string) =>
    api.post('/reports/generate', { type, period }).then(r => r.data),
  get: (id: string) => api.get(`/reports/${id}`).then(r => r.data),
};

// Capsules
export const capsules = {
  create: (data: { type: string; content: string; category: string }) =>
    api.post('/capsules', data).then(r => r.data),
  mine: () => api.get('/capsules/mine').then(r => r.data),
  stats: () => api.get('/capsules/stats').then(r => r.data),
};

// User
export const user = {
  profile: () => api.get('/user/profile').then(r => r.data),
  updatePushWindow: (pushWindow: string) =>
    api.put('/user/push-window', { pushWindow }).then(r => r.data),
  updateProfile: (nickname: string) =>
    api.put('/user/profile', { nickname }).then(r => r.data),
  export: () => api.get('/user/export').then(r => r.data),
};
