import { useEffect, useState } from 'react';
import { Download, Search } from 'lucide-react';
import api, { pkr } from '../api';
import { useApp, useRefresh } from '../context/AppContext';
import { Empty, Spinner, StatusPill, VerifiedBadge, fmtDateTime } from '../components/ui';

const STATUSES = ['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed', 'Cancelled'];

function useDebounced(v, ms = 300) {
  const [d, setD] = useState(v);
  useEffect(() => { const h = setTimeout(() => setD(v), ms); return () => clearTimeout(h); }, [v, ms]);
  return d;
}
const SearchBox = ({ value, onChange }) => {
  const { t } = useApp();
  return <div className="relative min-w-48 flex-1"><Search className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-muted" /><input className="input !ps-10" placeholder={t('search')} value={value} onChange={(e) => onChange(e.target.value)} /></div>;
};
const Table = ({ head, children }) => (
  <div className="card !p-0 overflow-x-auto"><table className="w-full"><thead><tr>{head.map((h) => <th key={h} className="th">{h}</th>)}</tr></thead><tbody className="divide-y divide-line">{children}</tbody></table></div>
);

export function AdminBookings() {
  const { t, toastErr } = useApp();
  const [f, setF] = useState({ search: '', status: '', category: '', area: '', payment: '' });
  const q = useDebounced(f);
  const [rows, setRows] = useState(null);
  const [cats, setCats] = useState([]);
  useEffect(() => { api.get('/services', { params: { all: 1 } }).then((r) => setCats(r.data.services)); }, []);
  useRefresh(() => { api.get('/admin/bookings', { params: q }).then((r) => setRows(r.data.bookings)); });
  useEffect(() => { window.dispatchEvent(new Event('sahulat:refresh')); }, [q]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const exportCsv = async () => {
    try {
      const r = await api.get('/admin/export/bookings.csv', { params: q, responseType: 'blob' });
      const url = URL.createObjectURL(r.data);
      const a = Object.assign(document.createElement('a'), { href: url, download: 'sahulat-bookings.csv' });
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) { toastErr(e); }
  };
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-extrabold">{t('nBookings')}</h1><button className="btn-primary" onClick={exportCsv}><Download className="h-4 w-4" />{t('exportCsv')}</button></div>
      <div className="flex flex-wrap gap-2">
        <SearchBox value={f.search} onChange={(v) => setF({ ...f, search: v })} />
        <select className="input !w-auto" value={f.status} onChange={set('status')}><option value="">{t('status')}: {t('all')}</option>{STATUSES.map((s) => <option key={s} value={s}>{t('st_' + s)}</option>)}</select>
        <select className="input !w-auto" value={f.category} onChange={set('category')}><option value="">{t('category')}: {t('all')}</option>{cats.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select>
        <select className="input !w-auto" value={f.payment} onChange={set('payment')}><option value="">{t('payment')}: {t('all')}</option>{['paid', 'unpaid', 'refunded'].map((s) => <option key={s} value={s}>{t(s)}</option>)}</select>
        <input className="input !w-40" placeholder={t('filterArea')} value={f.area} onChange={set('area')} />
      </div>
      {!rows ? <Spinner /> : rows.length === 0 ? <Empty text={t('empty')} /> : (
        <Table head={[t('tracking'), t('customer1'), t('provider1'), t('category'), t('area'), t('date'), t('status'), t('payment'), t('amount')]}>
          {rows.map((b) => (
            <tr key={b._id}><td className="td font-semibold" dir="ltr">{b.tracking}</td><td className="td">{b.customer?.name}</td>
              <td className="td">{b.provider?.user?.name} {b.provider?.status === 'approved' && <VerifiedBadge small />}</td>
              <td className="td">{t('cat_' + b.category)}</td><td className="td">{b.area}, {b.city}</td><td className="td whitespace-nowrap">{b.scheduledDate}</td>
              <td className="td"><StatusPill status={b.status} kind="booking" /></td><td className="td"><StatusPill status={b.paymentStatus} /></td><td className="td">{pkr(b.price)}</td></tr>
          ))}
        </Table>
      )}
    </div>
  );
}

export function AdminProviders() {
  const { t, toastErr, toast } = useApp();
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const s = useDebounced(search);
  const [rows, setRows] = useState(null);
  const load = () => api.get('/admin/providers', { params: { status, search: s } }).then((r) => setRows(r.data.providers));
  useEffect(() => { load(); }, [status, s]); // eslint-disable-line
  const act = async (id, st) => {
    const note = st === 'rejected' ? window.prompt('Reason (shown to provider)') : undefined;
    if (st === 'rejected' && note === null) return;
    try { await api.patch(`/admin/providers/${id}`, { status: st, note }); toast('✓'); load(); } catch (e) { toastErr(e); }
  };
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">{t('nProviders')}</h1>
      <div className="flex flex-wrap gap-2">
        <SearchBox value={search} onChange={setSearch} />
        <select className="input !w-auto" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">{t('all')}</option>{['pending', 'approved', 'rejected'].map((x) => <option key={x} value={x}>{t(x)}</option>)}</select>
      </div>
      {!rows ? <Spinner /> : rows.length === 0 ? <Empty text={t('empty')} /> : (
        <Table head={[t('provider1'), t('category'), t('area'), t('price'), t('documents'), t('status'), t('actions')]}>
          {rows.map((p) => (
            <tr key={p._id}>
              <td className="td"><div className="font-semibold">{p.user?.name}</div><div className="text-xs text-muted">{p.title}</div></td>
              <td className="td">{t('cat_' + p.category)}</td><td className="td">{p.area}, {p.city}</td><td className="td">{pkr(p.price)}</td>
              <td className="td">{p.documents.length ? p.documents.map((d, i) => <a key={i} href={d.url} target="_blank" rel="noreferrer" className="me-2 text-xs text-brand hover:underline">{t('viewDoc')} {i + 1}</a>) : <span className="text-xs text-muted">{t('noDocs')}</span>}</td>
              <td className="td"><StatusPill status={p.status} /></td>
              <td className="td"><div className="flex gap-1.5">
                {p.status !== 'approved' && <button className="btn-mint !px-2.5 !py-1.5 text-xs" onClick={() => act(p._id, 'approved')}>{t('approve')}</button>}
                {p.status !== 'rejected' && <button className="btn-danger !px-2.5 !py-1.5 text-xs" onClick={() => act(p._id, 'rejected')}>{t('reject')}</button>}
              </div></td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}

export function AdminUsers() {
  const { t, toastErr } = useApp();
  const [role, setRole] = useState('');
  const [search, setSearch] = useState('');
  const s = useDebounced(search);
  const [rows, setRows] = useState(null);
  const load = () => api.get('/admin/users', { params: { role, search: s } }).then((r) => setRows(r.data.users));
  useEffect(() => { load(); }, [role, s]); // eslint-disable-line
  const toggle = async (u) => { try { await api.patch(`/admin/users/${u._id}`, { active: !u.active }); load(); } catch (e) { toastErr(e); } };
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">{t('nUsers')}</h1>
      <div className="flex flex-wrap gap-2"><SearchBox value={search} onChange={setSearch} />
        <select className="input !w-auto" value={role} onChange={(e) => setRole(e.target.value)}><option value="">{t('all')}</option>{['customer', 'provider', 'admin'].map((r) => <option key={r} value={r}>{t(r)}</option>)}</select></div>
      {!rows ? <Spinner /> : (
        <Table head={[t('name'), t('email'), t('role'), t('city'), t('balance'), t('status'), t('actions')]}>
          {rows.map((u) => (
            <tr key={u._id}><td className="td font-semibold">{u.name}</td><td className="td" dir="ltr">{u.email}</td><td className="td">{t(u.role)}</td><td className="td">{u.city}</td><td className="td">{pkr(u.walletBalance)}</td>
              <td className="td"><span className={`pill ${u.active ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/20 text-rose-500'}`}>{u.active ? t('active') : t('inactive')}</span></td>
              <td className="td">{u.role !== 'admin' && <button className="btn-ghost !px-2.5 !py-1.5 text-xs" onClick={() => toggle(u)}>{u.active ? t('deactivate') : t('activate')}</button>}</td></tr>
          ))}
        </Table>
      )}
    </div>
  );
}

export function AdminServices() {
  const { t, lang, toastErr } = useApp();
  const [rows, setRows] = useState(null);
  const [form, setForm] = useState({ slug: '', name: '', nameUr: '', basePrice: '' });
  const load = () => api.get('/services', { params: { all: 1 } }).then((r) => setRows(r.data.services));
  useEffect(() => { load(); }, []);
  const add = async (e) => { e.preventDefault(); try { await api.post('/services', form); setForm({ slug: '', name: '', nameUr: '', basePrice: '' }); load(); } catch (er) { toastErr(er); } };
  const toggle = async (s) => { try { await api.patch(`/services/${s._id}`, { active: !s.active }); load(); } catch (e) { toastErr(e); } };
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">{t('nServices')}</h1>
      <form onSubmit={add} className="card grid gap-3 sm:grid-cols-5">
        <input className="input" placeholder={t('slug')} required value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} dir="ltr" />
        <input className="input" placeholder="Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input className="input" placeholder={t('nameUr')} value={form.nameUr} onChange={(e) => setForm({ ...form, nameUr: e.target.value })} />
        <input className="input" type="number" placeholder={t('basePrice')} value={form.basePrice} onChange={(e) => setForm({ ...form, basePrice: e.target.value })} />
        <button className="btn-primary">{t('newService')}</button>
      </form>
      {!rows ? <Spinner /> : (
        <Table head={[t('slug'), t('name'), t('nameUr'), t('basePrice'), t('status'), t('actions')]}>
          {rows.map((s) => (
            <tr key={s._id}><td className="td" dir="ltr">{s.slug}</td><td className="td font-semibold">{s.name}</td><td className="td">{s.nameUr}</td><td className="td">{pkr(s.basePrice)}</td>
              <td className="td"><span className={`pill ${s.active ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/20 text-rose-500'}`}>{s.active ? t('active') : t('inactive')}</span></td>
              <td className="td"><button className="btn-ghost !px-2.5 !py-1.5 text-xs" onClick={() => toggle(s)}>{s.active ? t('deactivate') : t('activate')}</button></td></tr>
          ))}
        </Table>
      )}
    </div>
  );
}

export function AdminPayments() {
  const { t } = useApp();
  const [rows, setRows] = useState(null);
  useRefresh(() => api.get('/admin/payments').then((r) => setRows(r.data.payments)));
  if (!rows) return <Spinner />;
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">{t('nPayments')}</h1>
      <p className="text-xs text-muted">{t('simNote')}</p>
      {rows.length === 0 ? <Empty text={t('empty')} /> : (
        <Table head={['Receipt', t('tracking'), t('customer1'), t('amount'), 'Method', t('status'), t('date')]}>
          {rows.map((p) => (
            <tr key={p._id}><td className="td font-semibold" dir="ltr">{p.receiptNo}</td><td className="td" dir="ltr">{p.booking?.tracking}</td><td className="td">{p.user?.name}</td><td className="td">{pkr(p.amount)}</td><td className="td text-xs">{p.method}</td>
              <td className="td"><StatusPill status={p.status} /></td><td className="td whitespace-nowrap">{fmtDateTime(p.createdAt)}</td></tr>
          ))}
        </Table>
      )}
    </div>
  );
}

export function AdminSettings() {
  const { t, theme, toggleTheme, lang, toggleLang } = useApp();
  return (
    <div className="max-w-xl space-y-4">
      <h1 className="text-2xl font-extrabold">{t('nSettings')}</h1>
      <div className="card flex items-center justify-between"><div><div className="font-semibold">{t('theme')}</div><div className="text-xs text-muted">{theme === 'dark' ? t('dark') : t('light')}</div></div><button className="btn-ghost" onClick={toggleTheme}>{theme === 'dark' ? t('light') : t('dark')}</button></div>
      <div className="card flex items-center justify-between"><div><div className="font-semibold">{t('language')}</div><div className="text-xs text-muted">{lang === 'en' ? 'English' : 'اردو'}</div></div><button className="btn-ghost" onClick={toggleLang}>{lang === 'en' ? 'اردو' : 'English'}</button></div>
      <div className="card text-sm text-muted"><div className="mb-1 font-semibold text-ink">{t('health')}</div>Payments and wallet balances are simulated. Admin sign-up requires the server's <code>ADMIN_INVITE_CODE</code>. Booking status history is append-only on the server.</div>
    </div>
  );
}
