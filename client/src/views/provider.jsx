import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Clock, MapPin, Trash2, Upload, AlertTriangle } from 'lucide-react';
import api, { pkr } from '../api';
import { useApp, useRefresh } from '../context/AppContext';
import { BookingCard, CatIcon, Empty, Section, Spinner, StatusPill } from '../components/ui';
import { WalletPage } from './Shared';
import ProfilePhoto from '../components/ProfilePhoto';

const NEXT = { Accepted: ['On the way', 'actOnway'], 'On the way': ['In Progress', 'actStart'], 'In Progress': ['Completed', 'actComplete'] };

function useTick(ms = 30000) {
  const [, set] = useState(0);
  useEffect(() => { const i = setInterval(() => set((x) => x + 1), ms); return () => clearInterval(i); }, [ms]);
}

function Elapsed({ since }) {
  const { t } = useApp();
  useTick();
  const m = Math.max(0, Math.floor((Date.now() - new Date(since).getTime()) / 60000));
  return <span className="flex items-center gap-1 text-xs text-muted"><Clock className="h-3 w-3" />{m < 60 ? `${m} ${t('min')}` : `${Math.floor(m / 60)} ${t('hr')}`} {t('ago')}</span>;
}

// mode: 'alerts' (Requested) | 'active' (Accepted / On the way / In Progress)
export function Jobs({ mode }) {
  const { t, toastErr } = useApp();
  const [list, setList] = useState(null);
  const [prof, setProf] = useState(undefined);
  const load = () => api.get('/bookings').then((r) => setList(r.data.bookings));
  useRefresh(load);
  useEffect(() => { api.get('/providers/me').then((r) => setProf(r.data.provider)); }, []);
  const act = async (id, status) => { try { await api.patch(`/bookings/${id}/status`, { status }); load(); } catch (e) { toastErr(e); } };

  if (!list) return <Spinner />;
  const shown = list.filter((b) => (mode === 'alerts' ? b.status === 'Requested' : ['Accepted', 'On the way', 'In Progress'].includes(b.status)));
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h1 className="text-xl font-extrabold">{mode === 'alerts' ? t('jobAlerts') : t('myJobs')}</h1>
        {mode === 'alerts' && <span className="pill bg-mint/20 text-teal-600 dark:text-mint"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-mint" />Live</span>}
      </div>
      {prof !== undefined && prof?.status !== 'approved' && (
        <Link to="/provider/profile" className="mb-4 flex items-start gap-2 rounded-xl border border-gold/40 bg-gold/10 p-3 text-sm text-amber-700 dark:text-gold"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{t('verifyBanner')}</Link>
      )}
      <div className="grid gap-3">
        {shown.length === 0 ? <Empty text={t('noJobs')} /> : shown.map((b) => (
          mode === 'alerts' ? (
            <div key={b._id} className="card border-brand/40">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/15 text-brand"><CatIcon slug={b.category} /></span>
                  <div><div className="text-sm font-bold">{t('cat_' + b.category)} <span className="pill ms-1 bg-brand/20 text-brand">{t('newJob')}</span></div><div className="text-xs text-muted">{b.customer?.name}</div></div></div>
                <Elapsed since={b.createdAt} />
              </div>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted"><span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{b.area}, {b.city}</span><span>{b.scheduledDate} · {b.slotStart}</span><b className="text-ink">{pkr(b.price)}</b></div>
              <div className="mt-3 flex gap-2">
                <button className="btn-primary flex-1" onClick={() => act(b._id, 'Accepted')}>{t('accept')}</button>
                <button className="btn-danger" onClick={() => act(b._id, 'Cancelled')}>{t('decline')}</button>
                <Link to={`/provider/jobs/${b._id}`} className="btn-ghost">→</Link>
              </div>
            </div>
          ) : (
            <BookingCard key={b._id} b={b} to={`/provider/jobs/${b._id}`} showProvider={false} showCustomer>
              {NEXT[b.status] && <button className="btn-primary mt-3 w-full" onClick={(e) => { e.preventDefault(); act(b._id, NEXT[b.status][0]); }}>{t(NEXT[b.status][1])}</button>}
            </BookingCard>
          )
        ))}
      </div>
    </div>
  );
}

const hhmm = (h) => `${String(h).padStart(2, '0')}:00`;
const dayStr = (off) => new Date(Date.now() + off * 86400000).toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' });

export function ProviderProfile() {
  const { t, lang, toast, toastErr } = useApp();
  const [prof, setProf] = useState(undefined);
  const [services, setServices] = useState([]);
  const [slots, setSlots] = useState([]);
  const [ns, setNs] = useState({ date: dayStr(1), start: '10:00', end: '11:00' });
  const { register, handleSubmit } = useForm();
  const [files, setFiles] = useState([]);

  const load = () => api.get('/providers/me').then((r) => { setProf(r.data.provider); setSlots(r.data.provider?.availability || []); });
  useEffect(() => { load(); api.get('/services').then((r) => setServices(r.data.services)); }, []);
  if (prof === undefined) return <Spinner />;

  const apply = async (d) => {
    const fd = new FormData();
    Object.entries(d).forEach(([k, v]) => fd.append(k, v));
    files.forEach((f) => fd.append('documents', f));
    try { await api.post('/providers/apply', fd); toast(t('submit') + ' ✓'); setFiles([]); load(); } catch (e) { toastErr(e); }
  };
  const uploadDocs = async () => {
    const fd = new FormData();
    files.forEach((f) => fd.append('documents', f));
    try { await api.post('/providers/me/documents', fd); setFiles([]); load(); } catch (e) { toastErr(e); }
  };
  const saveSlots = async () => { try { await api.put('/providers/me/availability', { slots }); toast(t('save') + ' ✓'); load(); } catch (e) { toastErr(e); } };
  const addSlot = () => {
    if (slots.some((s) => s.date === ns.date && s.start === ns.start)) return toast('Duplicate slot', 'error');
    setSlots([...slots, ns].sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)));
  };
  const quick = () => {
    const add = [];
    for (let d = 1; d <= 7; d++) for (const h of [10, 12, 15]) if (!slots.some((s) => s.date === dayStr(d) && s.start === hhmm(h))) add.push({ date: dayStr(d), start: hhmm(h), end: hhmm(h + 1) });
    setSlots([...slots, ...add].sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)));
  };
  const patch = async (body) => { try { await api.patch('/providers/me', body); load(); } catch (e) { toastErr(e); } };

  const FilePick = (
    <label className="btn-ghost cursor-pointer text-xs"><Upload className="h-3.5 w-3.5" />{t('upload')} {files.length > 0 && `(${files.length})`}
      <input type="file" hidden multiple accept="image/png,image/jpeg,image/webp,application/pdf" onChange={(e) => setFiles([...e.target.files].slice(0, 5))} /></label>
  );

  if (!prof || prof.status === 'rejected') {
    return (
      <div className="space-y-4">
      <ProfilePhoto />
      <form onSubmit={handleSubmit(apply)} className="card space-y-3">
        <h1 className="text-lg font-extrabold">{t('apply')}</h1>
        {prof?.status === 'rejected' && <div className="rounded-xl bg-rose-500/10 p-3 text-sm text-rose-500">{t('rejected')}: {prof.reviewNote}</div>}
        <div><label className="label">{t('category')}</label><select className="input" {...register('category', { required: true })}>{services.map((s) => <option key={s.slug} value={s.slug}>{lang === 'ur' && s.nameUr ? s.nameUr : s.name}</option>)}</select></div>
        <div><label className="label">{t('title')}</label><input className="input" {...register('title', { required: true })} /></div>
        <div><label className="label">{t('description')}</label><textarea className="input" rows={3} {...register('description')} /></div>
        <div className="grid grid-cols-2 gap-3"><div><label className="label">{t('area')}</label><input className="input" {...register('area')} /></div><div><label className="label">{t('city')}</label><input className="input" {...register('city')} /></div></div>
        <div className="grid grid-cols-2 gap-3"><div><label className="label">{t('price')}</label><input className="input" type="number" min={0} {...register('price', { required: true })} /></div><div><label className="label">{t('experience')}</label><input className="input" type="number" min={0} {...register('experience')} /></div></div>
        <div><label className="label">{t('documents')} (CNIC, certificates — PNG/JPG/PDF)</label>{FilePick}</div>
        <button className="btn-primary w-full">{t('submit')}</button>
      </form>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <ProfilePhoto />
      <div className="card">
        <div className="flex items-center justify-between"><h1 className="font-extrabold">{prof.title}</h1><StatusPill status={prof.status} /></div>
        {prof.status === 'pending' && <p className="mt-2 text-sm text-muted">{t('verifyBanner')}</p>}
        <div className="mt-3 flex items-center justify-between">
          <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" className="h-4 w-4 accent-brand" checked={prof.online} onChange={(e) => patch({ online: e.target.checked })} />{prof.online ? t('online') : t('offline')}</label>
          <div className="flex items-center gap-2"><span className="text-xs text-muted">{t('price')}</span><input className="input !w-28" type="number" defaultValue={prof.price} onBlur={(e) => Number(e.target.value) !== prof.price && patch({ price: Number(e.target.value) })} /></div>
        </div>
      </div>

      <Section title={t('availability')}>
        <div className="card space-y-3">
          <div className="grid grid-cols-3 gap-2" dir="ltr">
            <input className="input" type="date" min={dayStr(0)} value={ns.date} onChange={(e) => setNs({ ...ns, date: e.target.value })} />
            <input className="input" type="time" value={ns.start} onChange={(e) => setNs({ ...ns, start: e.target.value })} />
            <input className="input" type="time" value={ns.end} onChange={(e) => setNs({ ...ns, end: e.target.value })} />
          </div>
          <div className="flex flex-wrap gap-2"><button className="btn-ghost text-xs" onClick={addSlot}>{t('addSlot')}</button><button className="btn-ghost text-xs" onClick={quick}>{t('quickSlots')}</button></div>
          <div className="flex max-h-56 flex-wrap gap-2 overflow-y-auto" dir="ltr">
            {slots.filter((s) => s.date >= dayStr(0)).map((s) => (
              <span key={s.date + s.start} className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-card2 px-2 py-1 text-xs">{s.date.slice(5)} {s.start}–{s.end}
                <button onClick={() => setSlots(slots.filter((x) => x !== s))} aria-label={t('remove')}><Trash2 className="h-3 w-3 text-rose-500" /></button></span>
            ))}
          </div>
          <button className="btn-primary w-full" onClick={saveSlots}>{t('saveSlots')}</button>
        </div>
      </Section>

      <Section title={t('documents')}>
        <div className="card space-y-2">
          {prof.documents.length === 0 ? <p className="text-sm text-muted">{t('noDocs')}</p> : prof.documents.map((d, i) => <a key={i} href={d.url} target="_blank" rel="noreferrer" className="block truncate text-sm text-brand underline-offset-2 hover:underline">{d.name}</a>)}
          <div className="flex items-center gap-2 pt-1">{FilePick}{files.length > 0 && <button className="btn-primary text-xs" onClick={uploadDocs}>{t('submit')}</button>}</div>
        </div>
      </Section>
    </div>
  );
}

export function Earnings() {
  const [stats, setStats] = useState(null);
  useRefresh(() => api.get('/providers/me/stats').then((r) => setStats(r.data)));
  return <WalletPage stats={stats} />;
}
