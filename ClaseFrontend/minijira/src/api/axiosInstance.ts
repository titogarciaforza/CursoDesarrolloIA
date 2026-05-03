import axios from 'axios';

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api',
  headers: { 'Content-Type': 'application/json' },
});

// Request: adjunta JWT
axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem('minijira_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Response: manejo global de errores de auth
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('minijira_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
