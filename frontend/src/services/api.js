import axios from 'axios';
import { API_BASE_URL } from '../utils/constants';

export const TOKEN_STORAGE_KEY = 'seatsure_token';
export const USER_STORAGE_KEY = 'seatsure_user';

export function getStoredToken() {
  return (
    localStorage.getItem(TOKEN_STORAGE_KEY) ||
    sessionStorage.getItem(TOKEN_STORAGE_KEY) ||
    null
  );
}

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const hadToken = Boolean(getStoredToken());
    const requestUrl = error?.config?.url || '';
    if (status === 401 && hadToken && !requestUrl.includes('/auth/login')) {
      window.dispatchEvent(new CustomEvent('seatsure:session-expired'));
    }
    return Promise.reject(error);
  }
);

export function extractErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;
  if (error.response?.data?.message) return error.response.data.message;
  if (error.message === 'Network Error') {
    return 'Unable to reach the SeatSure backend API. Ensure the Spring Boot server is running.';
  }
  return fallback;
}

export default api;
