import axios from 'axios';

const TOKEN_KEY = 'spendwise.token';
export const SESSION_EXPIRED = 'spendwise:session-expired';

export const tokenStore = {
  get() { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } },
  set(token) { try { localStorage.setItem(TOKEN_KEY, token); } catch { /* storage blocked */ } },
  clear() { try { localStorage.removeItem(TOKEN_KEY); } catch { /* storage blocked */ } },
};

const client = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api', timeout: 15000 });

client.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

client.interceptors.response.use((response) => response, (error) => {
  const isLogin = /\/auth\/(login|register)$/.test(error.config?.url || '');
  if (error.response?.status === 401 && !isLogin) {
    tokenStore.clear();
    window.dispatchEvent(new Event(SESSION_EXPIRED));
  }
  return Promise.reject(error);
});

export function errorMessage(error) {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.response) return `The server could not complete the request (${error.response.status}). Is the backend running?`;
  if (error.request) return 'Cannot reach the server. Check that the backend is running.';
  return error.message || 'Something went wrong';
}

export default client;
