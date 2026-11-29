import client from './client.js';
import { today } from '../utils/dates.js';

const data = (promise) => promise.then((r) => r.data);

export const authApi = {
  register: (body) => data(client.post('/auth/register', body)),
  login: (body) => data(client.post('/auth/login', body)),
  me: () => data(client.get('/auth/me')),
  updateProfile: (body) => data(client.put('/auth/profile', body)),
  changePassword: (body) => data(client.put('/auth/password', body)),
  health: () => data(client.get('/health')),
};

export const transactionApi = {
  list: (params) => data(client.get('/transactions', { params })),
  create: (body) => data(client.post('/transactions', body)),
  update: (id, body) => data(client.put(`/transactions/${id}`, body)),
  remove: (id) => data(client.delete(`/transactions/${id}`)),
};

export const budgetApi = {
  list: (month) => data(client.get('/budgets', { params: { month, today: today() } })),
  create: (body) => data(client.post('/budgets', body)),
  update: (id, body) => data(client.put(`/budgets/${id}`, body)),
  remove: (id) => data(client.delete(`/budgets/${id}`)),
};

const withToday = () => ({ params: { today: today() } });

export const goalApi = {
  list: () => data(client.get('/goals', withToday())),
  create: (body) => data(client.post('/goals', body, withToday())),
  update: (id, body) => data(client.put(`/goals/${id}`, body, withToday())),
  remove: (id) => data(client.delete(`/goals/${id}`)),
  contribute: (id, body) => data(client.post(`/goals/${id}/contributions`, body, withToday())),
  removeContribution: (id, cid) => data(client.delete(`/goals/${id}/contributions/${cid}`, withToday())),
};

export const reportApi = {
  dashboard: (month) => data(client.get('/dashboard', { params: { month, today: today() } })),
  comparison: (month) => data(client.get('/reports/comparison', { params: { month, today: today() } })),
  report: (from, to) => data(client.get('/reports', { params: { from, to } })),
  async download(from, to, format) {
    try {
      const response = await client.get('/reports/export', { params: { from, to, format }, responseType: 'blob' });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = `spendwise-report-${from}-to-${to}.${format}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      // Error bodies arrive as blobs too; turn them back into JSON.
      if (error.response?.data instanceof Blob) {
        try { error.response.data = JSON.parse(await error.response.data.text()); } catch { error.response.data = undefined; }
      }
      throw error;
    }
  },
};
