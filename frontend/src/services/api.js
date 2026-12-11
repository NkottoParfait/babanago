import axios from 'axios';

const apiHostname = window.location.hostname || 'localhost';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || `http://${apiHostname}:5000/api`,
  timeout: 8000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
