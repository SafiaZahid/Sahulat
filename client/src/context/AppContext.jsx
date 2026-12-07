import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import api, { errMsg } from '../api';
import { dict } from '../i18n';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export const DEMO = {
  customer: { email: 'customer@sahulat.pk', password: 'Demo@1234' },
  provider: { email: 'provider@sahulat.pk', password: 'Demo@1234' },
  admin: { email: 'admin@sahulat.pk', password: 'Demo@1234' },
};
export const homeFor = (role) => (role === 'admin' ? '/admin' : role === 'provider' ? '/provider' : '/app');

export function AppProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem('sh_theme') || 'dark');
  const [lang, setLang] = useState(() => localStorage.getItem('sh_lang') || 'en');
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [unread, setUnread] = useState(0);
  const [toasts, setToasts] = useState([]);
  const [bazarCart, setBazarCart] = useState([]);
  const langRef = useRef(lang);
  langRef.current = lang;

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('sh_theme', theme);
  }, [theme]);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
    localStorage.setItem('sh_lang', lang);
  }, [lang]);

  const t = useCallback((k) => dict[lang]?.[k] ?? dict.en[k] ?? k, [lang]);

  const toast = useCallback((msg, kind = 'info') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((x) => [...x, { id, msg, kind }]);
    setTimeout(() => setToasts((x) => x.filter((i) => i.id !== id)), 4000);
  }, []);
  const toastErr = useCallback((e) => toast(errMsg(e), 'error'), [toast]);

  const refreshUnread = useCallback(() => {
    api.get('/notifications/unread-count').then((r) => setUnread(r.data.count)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!localStorage.getItem('sh_token')) return setReady(true);
    api.get('/auth/me').then((r) => setUser(r.data.user)).catch(() => localStorage.removeItem('sh_token')).finally(() => setReady(true));
  }, []);

  // Real-time: JWT-authenticated socket joins user/role rooms server-side
  useEffect(() => {
    if (!user) return;
    refreshUnread();
    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || (process.env.NODE_ENV === 'development' ? 'http://localhost:5000' : '/');
    const s = io(socketUrl, { auth: { token: localStorage.getItem('sh_token') } });
    s.on('notification', (n) => {
      setUnread((u) => u + 1);
      toast(langRef.current === 'ur' ? n.titleUr || n.title : n.title);
    });
    ['booking:update', 'job:new', 'notification'].forEach((ev) => s.on(ev, () => window.dispatchEvent(new Event('sahulat:refresh'))));
    return () => s.disconnect();
  }, [user?._id]); // eslint-disable-line react-hooks/exhaustive-deps

  const authenticate = (data) => {
    localStorage.setItem('sh_token', data.token);
    setBazarCart([]);
    setUser(data.user);
    return data.user;
  };
  const login = async (email, password) => authenticate((await api.post('/auth/login', { email, password })).data);
  const register = async (body) => authenticate((await api.post('/auth/register', body)).data);
  const demoLogin = (role) => login(DEMO[role].email, DEMO[role].password);
  const logout = () => {
    localStorage.removeItem('sh_token');
    setUser(null);
    setUnread(0);
    setBazarCart([]);
  };

  const value = {
    theme, toggleTheme: () => setTheme((x) => (x === 'dark' ? 'light' : 'dark')),
    lang, toggleLang: () => setLang((x) => (x === 'en' ? 'ur' : 'en')), t,
    user, setUser, ready, login, register, demoLogin, logout,
    unread, setUnread, refreshUnread, toast, toastErr, bazarCart, setBazarCart,
  };

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-3 z-50 flex flex-col items-center gap-2 px-3">
        {toasts.map((x) => (
          <div key={x.id} className={`pointer-events-auto max-w-sm rounded-xl px-4 py-2.5 text-sm font-medium text-white shadow-xl ${x.kind === 'error' ? 'bg-rose-500' : 'bg-brand'}`}>
            {x.msg}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

// Run `fn` on mount and whenever a real-time event arrives
export function useRefresh(fn) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    const run = () => ref.current();
    run();
    window.addEventListener('sahulat:refresh', run);
    return () => window.removeEventListener('sahulat:refresh', run);
  }, []);
}
