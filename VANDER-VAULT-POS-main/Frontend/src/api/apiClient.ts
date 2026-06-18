import axios from 'axios';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Request interceptor to add the JWT token to headers
apiClient.interceptors.request.use(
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

const AUTH_PUBLIC_PATHS = [
  'users/login/',
  'users/register/',
  'users/password-reset/',
  'users/password-reset/confirm/',
];

function isPublicAuthRequest(url?: string): boolean {
  if (!url) return false;
  return AUTH_PUBLIC_PATHS.some((path) => url.includes(path));
}

// Response interceptor — only sign out on 401 for authenticated API calls (not failed login)
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url as string | undefined;

    if (status === 401 && !isPublicAuthRequest(requestUrl)) {
      const hadToken = Boolean(localStorage.getItem('token'));
      if (hadToken) {
        localStorage.removeItem('token');
        localStorage.removeItem('vvpos-auth');
        window.location.href = '/';
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;
