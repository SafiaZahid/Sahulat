import axios from 'axios';

const api = axios.create({ baseURL: (process.env.NEXT_PUBLIC_API_URL || '') + '/api' });

api.interceptors.request.use((cfg) => {
  const t = localStorage.getItem('sh_token');
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

api.interceptors.response.use(
  (r) => r,
  (e) => {
    const url = e.config?.url || '';
    if (e.response?.status === 401 && !url.startsWith('/auth/login')) {
      localStorage.removeItem('sh_token');
      if (!location.pathname.startsWith('/login') && !location.pathname.startsWith('/track')) location.href = '/login';
    }
    return Promise.reject(e);
  }
);

export const errMsg = (e) => e?.response?.data?.message || e?.message || 'Something went wrong';
export const pkr = (n) => `Rs ${Number(n || 0).toLocaleString('en-PK')}`;
export default api;
