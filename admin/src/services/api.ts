import axios from 'axios';

const api = axios.create({
  baseURL: '/api/v1',
});

// Otomatis pasang Bearer Token dari localStorage jika ada
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('urbanpulse_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
