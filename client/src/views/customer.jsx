import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Search, MapPin, ChevronRight } from 'lucide-react';
import api, { pkr } from '../api';
import { useApp, useRefresh } from '../context/AppContext';
import { BookingCard, CatIcon, Empty, Section, Spinner, Stars, VerifiedBadge, StatusPill, fmtDate } from '../components/ui';
import { BookingTimeline } from './BookingDetail';

export function Home() {
  const { t, user, lang } = useApp();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [services, setServices] = useState([]);
  const [top, setTop] = useState(null);
  const [live, setLive] = useState(null);

  useEffect(() => {
    api.get('/services').then((r) => setServices(r.data.services));
    api.get('/providers', { params: { sort: 'smart' } }).then((r) => setTop(r.data.providers.slice(0, 4)));
  }, []);
  useRefresh(() => api.get('/bookings').then((r) => setLive(r.data.bookings.find((b) => !['Completed', 'Cancelled'].includes(b.status)) || false)));

  return (
    <div>
      <p className="text-sm text-muted">{t('greeting')} 👋</p>
      <h1 className="text-2xl font-extrabold">{user.name}</h1>
      <form onSubmit={(e) => { e.preventDefault(); nav(`/app/services?search=${encodeURIComponent(q)}`); }} className="relative mt-4">
        <Search className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-muted" />
        <input className="input !ps-10" placeholder={t('searchPh')} value={q} onChange={(e) => setQ(e.target.value)} />
      </form>

      <Section title={t('categories')}>
        <div className="grid grid-cols-4 gap-3">
          {services.map((s) => (
            <Link key={s.slug} to={`/app/services?category=${s.slug}`} className="flex flex-col items-center gap-1.5 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-card text-brand shadow-sm transition hover:border-brand dark:text-violet-300"><CatIcon slug={s.slug} className="h-6 w-6" /></span>
              <span className="text-[11px] font-medium">{lang === 'ur' && s.nameUr ? s.nameUr : s.name}</span>
            </Link>
          ))}
        </div>
      </Section>

      <Section title={t('activeBooking')} action={<Link to="/app/bookings" className="text-xs font-semibold text-brand">{t('viewAll')}</Link>}>
        {live === null ? <Spinner /> : live ? (
          <Link to={`/app/bookings/${live._id}`} className="card block border-brand/40">
            <div className="mb-3 flex items-center justify-between"><span className="text-sm font-bold">{live.tracking}</span><StatusPill status={live.status} kind="booking" /></div>
            <BookingTimeline status={live.status} compact />
            <div className="mt-3 flex items-center gap-2 text-xs text-muted"><MapPin className="h-3.5 w-3.5" />{live.area || live.city} · {live.scheduledDate} {live.slotStart}</div>
          </Link>
        ) : <Empty text={t('noActive')} />}
      </Section>

      <Section title={t('featured')}>
        {!top ? <Spinner /> : <div className="grid gap-3">{top.map((p) => <ProviderCard key={p._id} p={p} />)}</div>}
      </Section>
    </div>
  );
}

export function ProviderCard({ p }) {
  const { t } = useApp();
  return (
    <Link to={`/app/provider/${p._id}`} className="card flex items-center gap-3 transition hover:border-brand">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-brand/15 text-brand dark:text-violet-300">{p.avatarUrl ? <img src={p.avatarUrl} alt="" className="h-full w-full object-cover" /> : <CatIcon slug={p.category} className="h-6 w-6" />}</span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2"><span className="truncate text-sm font-bold">{p.name}</span>{p.verified && <VerifiedBadge small />}</div>
        <div className="truncate text-xs text-muted">{p.title}</div>
        <div className="mt-1 flex items-center gap-3 text-xs text-muted"><Stars value={p.rating} count={p.ratingCount} /><span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{p.area}, {p.city}</span></div>
      </div>
      <div className="text-end"><div className="text-sm font-bold">{pkr(p.price)}</div><div className="text-[10px] text-muted">{t('perVisit')}</div></div>
      <ChevronRight className="h-4 w-4 text-muted rtl:rotate-180" />
    </Link>
  );
}

export function Services() {
  const { t, lang } = useApp();
  const [sp, setSp] = useSearchParams();
  const category = sp.get('category') || '';
  const search = sp.get('search') || '';
  const [area, setArea] = useState('');
  const [sort, setSort] = useState('smart');
  const [services, setServices] = useState([]);
  const [list, setList] = useState(null);

  useEffect(() => { api.get('/services').then((r) => setServices(r.data.services)); }, []);
  useEffect(() => {
    setList(null);
    const h = setTimeout(() => api.get('/providers', { params: { category, search, area, sort } }).then((r) => setList(r.data.providers)), 250);
    return () => clearTimeout(h);
  }, [category, search, area, sort]);

  const set = (k, v) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); setSp(n, { replace: true }); };

  return (
    <div>
      <div className="relative"><Search className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-muted" /><input className="input !ps-10" placeholder={t('searchPh')} value={search} onChange={(e) => set('search', e.target.value)} /></div>
      <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
        {[{ slug: '', name: t('all'), nameUr: t('all') }, ...services].map((s) => (
          <button key={s.slug} onClick={() => set('category', s.slug)} className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold ${category === s.slug ? 'border-brand bg-brand text-white' : 'border-line bg-card text-muted'}`}>{lang === 'ur' && s.nameUr ? s.nameUr : s.name}</button>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <input className="input" placeholder={t('filterArea')} value={area} onChange={(e) => setArea(e.target.value)} />
        <select className="input" value={sort} onChange={(e) => setSort(e.target.value)}><option value="smart">SmartMatch</option><option value="rating">{t('sortRating')}</option><option value="price">{t('sortPrice')}</option></select>
      </div>
      <div className="mt-4 grid gap-3">{!list ? <Spinner /> : list.length ? list.map((p) => <ProviderCard key={p._id} p={p} />) : <Empty text={t('empty')} />}</div>
    </div>
  );
}

export function ProviderDetail() {
  const { id } = useParams();
  const { t, toast, toastErr, user } = useApp();
  const nav = useNavigate();
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [slot, setSlot] = useState(null);
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const loadProvider = () => {
    setLoadError(false);
    api.get(`/providers/${id}`)
      .then((r) => setData(r.data))
      .catch((error) => { setLoadError(true); toastErr(error); });
  };
  useEffect(() => { setData(null); loadProvider(); }, [id]); // eslint-disable-line
  if (!data) return loadError ? (
    <section role="alert" className="card mx-auto max-w-lg text-center">
      <p className="text-sm text-muted">{t('providerLoadError')}</p>
      <button className="btn-ghost mt-4" onClick={loadProvider}>{t('retry')}</button>
    </section>
  ) : <Spinner />;
  const { provider: p, freeSlots, reviews } = data;
  const byDate = freeSlots.reduce((m, s) => ((m[s.date] ||= []).push(s), m), {});

  const submit = async () => {
    setBusy(true);
    try {
      const r = await api.post('/bookings', { providerId: p._id, date: slot.date, slotStart: slot.start, address: address || `${user.area || ''}, ${user.city}`, notes });
      toast(t('booked'));
      nav(`/app/bookings/${r.data.booking._id}`);
    } catch (e) { toastErr(e); api.get(`/providers/${id}`).then((r) => setData(r.data)); setSlot(null); setBusy(false); }
  };

  return (
    <div>
      <div className="card">
        <div className="flex items-start gap-3">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-brand/15 text-brand dark:text-violet-300">{p.avatarUrl ? <img src={p.avatarUrl} alt="" className="h-full w-full object-cover" /> : <CatIcon slug={p.category} className="h-7 w-7" />}</span>
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2"><h1 className="text-lg font-extrabold">{p.name}</h1>{p.verified && <VerifiedBadge />}</div>
            <div className="text-sm text-muted">{p.title}</div>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted"><Stars value={p.rating} count={p.ratingCount} /><span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{p.area}, {p.city}</span><span>{p.experience}+ yrs</span></div>
          </div>
        </div>
        {p.description && <p className="mt-3 text-sm text-muted">{p.description}</p>}
        <div className="mt-3 text-lg font-extrabold">{pkr(p.price)} <span className="text-xs font-normal text-muted">{t('perVisit')}</span></div>
      </div>

      <Section title={t('pickSlot')}>
        {Object.keys(byDate).length === 0 ? <Empty text={t('noSlots')} /> : (
          <div className="space-y-3">
            {Object.entries(byDate).slice(0, 5).map(([d, slots]) => (
              <div key={d}><div className="mb-1.5 text-xs font-semibold text-muted">{fmtDate(d)}</div>
                <div className="flex flex-wrap gap-2">{slots.map((s) => {
                  const on = slot?.date === s.date && slot?.start === s.start;
                  return <button key={s.start} onClick={() => setSlot(s)} className={`rounded-xl border px-3 py-2 text-sm font-semibold ${on ? 'border-brand bg-brand text-white' : 'border-line bg-card'}`} dir="ltr">{s.start}–{s.end}</button>;
                })}</div></div>
            ))}
          </div>
        )}
      </Section>

      {slot && (
        <div className="card mt-4 space-y-3">
          <div><label className="label">{t('address')}</label><input className="input" value={address} onChange={(e) => setAddress(e.target.value)} placeholder={`${user.area || ''}, ${user.city}`} /></div>
          <div><label className="label">{t('notes')}</label><textarea className="input" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
          <button className="btn-primary w-full" disabled={busy} onClick={submit}>{t('book')} · {pkr(p.price)}</button>
        </div>
      )}

      {reviews.length > 0 && (
        <Section title={t('reviews')}>
          <div className="space-y-2">{reviews.map((r) => (
            <div key={r._id} className="card"><div className="flex items-center justify-between text-sm font-semibold">{r.name}<Stars value={r.rating} /></div>{r.comment && <p className="mt-1 text-sm text-muted">{r.comment}</p>}</div>
          ))}</div>
        </Section>
      )}
    </div>
  );
}

export function MyBookings() {
  const { t } = useApp();
  const [list, setList] = useState(null);
  const [tab, setTab] = useState('active');
  useRefresh(() => api.get('/bookings').then((r) => setList(r.data.bookings)));
  if (!list) return <Spinner />;
  const isActive = (b) => !['Completed', 'Cancelled'].includes(b.status);
  const shown = list.filter((b) => (tab === 'active' ? isActive(b) : !isActive(b)));
  return (
    <div>
      <h1 className="mb-3 text-xl font-extrabold">{t('nBookings')}</h1>
      <div className="mb-4 grid grid-cols-2 gap-2 rounded-xl bg-card2 p-1">
        {[['active', t('active')], ['past', t('all') + ' / ' + t('st_Completed')]].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`rounded-lg py-2 text-sm font-semibold ${tab === k ? 'bg-brand text-white' : 'text-muted'}`}>{l}</button>
        ))}
      </div>
      <div className="grid gap-3">{shown.length ? shown.map((b) => <BookingCard key={b._id} b={b} to={`/app/bookings/${b._id}`} />) : <Empty text={t('empty')} />}</div>
    </div>
  );
}
