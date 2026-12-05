import { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Bell } from 'lucide-react';
import api, { pkr } from '../api';
import { useApp, useRefresh } from '../context/AppContext';
import { Empty, Spinner, fmtDateTime } from '../components/ui';

export function WalletPage({ stats }) {
  const { t, toast, toastErr, setUser, user } = useApp();
  const [w, setW] = useState(null);
  const [amount, setAmount] = useState(5000);
  const load = () => api.get('/wallet').then((r) => setW(r.data));
  useRefresh(load);
  if (!w) return <Spinner />;
  const topUp = async () => {
    try { const r = await api.post('/wallet/topup', { amount }); setUser({ ...user, walletBalance: r.data.balance }); toast(t('paidOk')); load(); } catch (e) { toastErr(e); }
  };
  return (
    <div className="space-y-4">
      <div className="card bg-gradient-to-br from-brand to-violet-500 text-white">
        <div className="text-xs opacity-80">{t('balance')}</div>
        <div className="text-3xl font-extrabold">{pkr(w.balance)}</div>
        <div className="mt-1 text-[11px] opacity-80">{t('simNote')}</div>
      </div>
      {stats && (
        <div className="grid grid-cols-3 gap-3">
          {[[t('earnings'), pkr(stats.earnings)], [t('completedJobs'), stats.completed], [t('activeJobs'), stats.active]].map(([k, v]) => (
            <div key={k} className="card !p-3"><div className="text-[11px] text-muted">{k}</div><div className="mt-1 text-base font-extrabold">{v}</div></div>
          ))}
        </div>
      )}
      <div className="card">
        <div className="mb-2 flex flex-wrap gap-2">{[1000, 5000, 10000].map((n) => <button key={n} onClick={() => setAmount(n)} className={`rounded-full border px-3 py-1 text-xs font-semibold ${amount === n ? 'border-brand bg-brand text-white' : 'border-line'}`}>{pkr(n)}</button>)}</div>
        <div className="flex gap-2"><input className="input" type="number" min={100} max={100000} value={amount} onChange={(e) => setAmount(e.target.value)} /><button className="btn-primary" onClick={topUp}>{t('topUp')}</button></div>
      </div>
      <div>
        <h2 className="mb-2 font-bold">{t('transactions')}</h2>
        {w.transactions.length === 0 ? <Empty text={t('empty')} /> : (
          <div className="card divide-y divide-line !p-0">{w.transactions.map((x) => (
            <div key={x._id} className="flex items-center gap-3 px-4 py-3">
              <span className={`flex h-8 w-8 items-center justify-center rounded-full ${x.direction === 'credit' ? 'bg-emerald-500/15 text-emerald-500' : 'bg-rose-500/15 text-rose-500'}`}>{x.direction === 'credit' ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}</span>
              <div className="min-w-0 flex-1"><div className="truncate text-sm font-medium">{x.description || x.type}</div><div className="text-xs text-muted">{fmtDateTime(x.createdAt)}</div></div>
              <div className={`text-sm font-bold ${x.direction === 'credit' ? 'text-emerald-500' : ''}`}>{x.direction === 'credit' ? '+' : '−'}{pkr(x.amount)}</div>
            </div>
          ))}</div>
        )}
      </div>
    </div>
  );
}

export function Notifications() {
  const { t, lang, refreshUnread } = useApp();
  const [list, setList] = useState(null);
  const load = () => api.get('/notifications').then((r) => { setList(r.data.notifications); refreshUnread(); });
  useRefresh(load);
  if (!list) return <Spinner />;
  const read = async (n) => { if (!n.read) { await api.patch(`/notifications/${n._id}/read`); load(); } };
  const readAll = async () => { await api.patch('/notifications/read-all'); load(); };
  return (
    <div>
      <div className="mb-3 flex items-center justify-between"><h1 className="text-xl font-extrabold">{t('notifications')}</h1><button className="text-xs font-semibold text-brand" onClick={readAll}>{t('markAll')}</button></div>
      {list.length === 0 ? <Empty text={t('noNotif')} /> : (
        <div className="space-y-2">{list.map((n) => (
          <button key={n._id} onClick={() => read(n)} className={`card flex w-full items-start gap-3 text-start ${n.read ? 'opacity-70' : 'border-brand/50'}`}>
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand/15 text-brand"><Bell className="h-4 w-4" /></span>
            <div className="min-w-0 flex-1"><div className="text-sm font-semibold">{lang === 'ur' && n.titleUr ? n.titleUr : n.title}</div><div className="text-xs text-muted">{lang === 'ur' && n.bodyUr ? n.bodyUr : n.body}</div><div className="mt-1 text-[10px] text-muted">{fmtDateTime(n.createdAt)}</div></div>
            {!n.read && <span className="mt-1 h-2 w-2 rounded-full bg-brand" />}
          </button>
        ))}</div>
      )}
    </div>
  );
}
