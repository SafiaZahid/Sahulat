import { useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Download, MapPin, ReceiptText, Star, Share2, ShieldCheck } from 'lucide-react';
import api, { pkr } from '../api';
import { useApp, useRefresh } from '../context/AppContext';
import { CatIcon, Spinner, StatusPill, VerifiedBadge, fmtDateTime } from '../components/ui';

const FLOW = ['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed'];
const CITY_BBOX = { Karachi: [66.9, 24.78, 67.2, 24.98], Lahore: [74.2, 31.42, 74.45, 31.62], Islamabad: [72.95, 33.62, 73.2, 33.78], Rawalpindi: [72.95, 33.55, 73.15, 33.68] };

// Step progress; cancelled bookings show a single red state
export function BookingTimeline({ status, history = [], compact }) {
  const { t } = useApp();
  const idx = FLOW.indexOf(status);
  const at = (s) => history.find((h) => h.status === s)?.at;
  return (
    <ol className={compact ? 'flex items-center' : 'space-y-0'}>
      {FLOW.map((s, i) => {
        const done = status !== 'Cancelled' && i <= idx;
        return compact ? (
          <li key={s} className="flex flex-1 items-center last:flex-none">
            <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] ${done ? 'bg-mint text-slate-900' : 'bg-card2 text-muted'}`}>{done ? <Check className="h-3 w-3" /> : i + 1}</span>
            {i < FLOW.length - 1 && <span className={`mx-1 h-0.5 flex-1 ${done && i < idx ? 'bg-mint' : 'bg-line'}`} />}
          </li>
        ) : (
          <li key={s} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${done ? 'bg-mint text-slate-900' : 'bg-card2 text-muted'}`}>{done ? <Check className="h-3.5 w-3.5" /> : i + 1}</span>
              {i < FLOW.length - 1 && <span className={`h-6 w-0.5 ${done && i < idx ? 'bg-mint' : 'bg-line'}`} />}
            </div>
            <div className="pb-4"><div className={`text-sm font-semibold ${done ? '' : 'text-muted'}`}>{t('st_' + s)}</div>{at(s) && <div className="text-xs text-muted">{fmtDateTime(at(s))}</div>}</div>
          </li>
        );
      })}
      {status === 'Cancelled' && !compact && (
        <li className="flex gap-3"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-500 text-xs text-white">✕</span><div><div className="text-sm font-semibold text-rose-500">{t('st_Cancelled')}</div>{at('Cancelled') && <div className="text-xs text-muted">{fmtDateTime(at('Cancelled'))}</div>}</div></li>
      )}
    </ol>
  );
}

const NEXT = { Accepted: ['On the way', 'actOnway'], 'On the way': ['In Progress', 'actStart'], 'In Progress': ['Completed', 'actComplete'] };

export default function BookingDetail() {
  const { id } = useParams();
  const { t, toast, toastErr, setUser, user } = useApp();
  const nav = useNavigate();
  const [data, setData] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const idemKey = useRef(null);

  const load = async () => {
    try {
      const r = await api.get(`/bookings/${id}`);
      setData(r.data);
      if (r.data.booking.paymentStatus !== 'unpaid') api.get(`/bookings/${id}/receipt`).then((x) => setReceipt(x.data.receipt));
    } catch (e) { toastErr(e); }
  };
  useRefresh(load);
  if (!data) return <Spinner />;
  const { booking: b, actorRole } = data;
  const isCustomer = actorRole === 'customer';
  const isProvider = actorRole === 'provider';

  const setStatus = async (status) => {
    try { await api.patch(`/bookings/${id}/status`, { status }); await load(); } catch (e) { toastErr(e); }
  };
  const pay = async () => {
    idemKey.current ||= crypto.randomUUID(); // same key on retries => never double-charged
    try {
      const r = await api.post('/payments', { bookingId: id }, { headers: { 'Idempotency-Key': idemKey.current } });
      toast(t('paidOk'));
      if (r.data.balance !== undefined) setUser({ ...user, walletBalance: r.data.balance });
      idemKey.current = null;
      load();
    } catch (e) {
      if (e.response?.status === 402) { idemKey.current = null; toast(t('insufficient'), 'error'); } else toastErr(e);
    }
  };
  const review = async () => {
    try { await api.post('/reviews', { bookingId: id, rating, comment }); load(); } catch (e) { toastErr(e); }
  };

  const bbox = CITY_BBOX[b.city] || CITY_BBOX.Karachi;
  const next = NEXT[b.status];

  return (
    <div className="space-y-4">
      <button onClick={() => nav(-1)} className="text-sm font-semibold text-brand">← {t('back')}</button>
      <div className="card">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand/15 text-brand dark:text-violet-300"><CatIcon slug={b.category} className="h-6 w-6" /></span>
            <div><div className="font-bold">{t('cat_' + b.category)}</div><div className="text-xs text-muted">{b.tracking}</div></div>
          </div>
          <StatusPill status={b.status} kind="booking" />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div><div className="label">{t('provider1')}</div>{b.provider?.user?.name} {b.provider?.status === 'approved' && <VerifiedBadge small />}</div>
          <div><div className="label">{t('customer1')}</div>{b.customer?.name}</div>
          <div><div className="label">{t('date')}</div>{b.scheduledDate} · <span dir="ltr">{b.slotStart}–{b.slotEnd}</span></div>
          <div><div className="label">{t('amount')}</div><b>{pkr(b.price)}</b> <StatusPill status={b.paymentStatus} /></div>
          <div className="col-span-2"><div className="label">{t('address')}</div><span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-muted" />{b.address || b.area}</span></div>
          {b.notes && <div className="col-span-2"><div className="label">{t('notes')}</div>{b.notes}</div>}
        </div>

        {isProvider && (
          <div className="mt-4 flex flex-wrap gap-2">
            {b.status === 'Requested' && <><button className="btn-primary flex-1" onClick={() => setStatus('Accepted')}>{t('actAccept')}</button><button className="btn-danger" onClick={() => setStatus('Cancelled')}>{t('decline')}</button></>}
            {next && <><button className="btn-primary flex-1" onClick={() => setStatus(next[0])}>{t(next[1])}</button>{b.status !== 'In Progress' && <button className="btn-danger" onClick={() => setStatus('Cancelled')}>{t('cancel')}</button>}</>}
          </div>
        )}
        {isCustomer && (
          <div className="mt-4 flex flex-wrap gap-2">
            {b.paymentStatus === 'unpaid' && b.status !== 'Cancelled' && <button className="btn-primary flex-1" onClick={pay}>{t('payWallet')} · {pkr(b.price)}</button>}
            {['Requested', 'Accepted'].includes(b.status) && <button className="btn-danger" onClick={() => setStatus('Cancelled')}>{t('cancel')}</button>}
          </div>
        )}
        {isCustomer && b.paymentStatus === 'unpaid' && <p className="mt-2 text-[11px] text-muted">{t('simNote')}</p>}
      </div>

      <div className="card border-emerald-500/30">
        <div className="flex items-center gap-2 font-bold"><ShieldCheck className="h-5 w-5 text-emerald-500"/> TrustShield · Booking safety</div>
        <p className="mt-2 text-xs leading-5 text-muted">Check the provider's verified badge, keep your tracking number private, and use the booking timeline to follow progress. Share booking details with someone you trust if needed.</p>
        <button className="btn-ghost mt-3 w-full" onClick={() => {
          const url = `${window.location.origin}/track/${b.tracking}`;
          const payload = { title: `Sahulat booking ${b.tracking}`, text: `My Sahulat service booking: ${b.tracking}`, url };
          if (navigator.share) navigator.share(payload).catch(() => {});
          else navigator.clipboard?.writeText(`${payload.text} ${url}`);
        }}><Share2 className="h-4 w-4"/> Share booking details</button>
      </div>

      <div className="card"><h3 className="mb-3 text-sm font-bold">{t('timeline')}</h3><BookingTimeline status={b.status} history={b.statusHistory} /></div>

      <div className="card overflow-hidden !p-0">
        <div className="px-4 pt-3 text-sm font-bold">{t('areaMap')} · {b.area || b.city}</div>
        <iframe title="map" className="mt-2 h-44 w-full border-0" loading="lazy" src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox.join('%2C')}&layer=mapnik`} />
      </div>

      {receipt && receipt.paymentStatus !== 'unpaid' && (
        <div className="receipt-paper card relative overflow-hidden border-brand/25 bg-gradient-to-br from-brand/5 via-card to-mint/10" id="receipt">
          <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand via-violet-500 to-mint" />
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="receipt-mark flex h-11 w-11 items-center justify-center rounded-xl bg-brand/10 text-brand dark:text-violet-300"><ReceiptText className="h-5 w-5" /></span>
              <div><h3 className="font-bold">{t('receipt')}</h3><div className="receipt-muted text-xs text-muted">{t('appName')}</div></div>
            </div>
            <button onClick={() => window.print()} title={t('downloadReceipt')} className="btn-ghost !px-2.5 !py-1.5 text-xs print:hidden"><Download className="h-3.5 w-3.5" />{t('downloadReceipt')}</button>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-[auto_minmax(0,1fr)]">
            <div className="receipt-qr flex flex-col items-center justify-center gap-2 rounded-xl border border-line bg-white p-3">
              <QRCodeSVG value={receipt.trackUrl} size={104} />
              <span className="receipt-muted text-center text-[11px] text-muted">{t('scanQr')}</span>
            </div>
            <div className="grid content-start gap-2 sm:grid-cols-2">
              <div className="receipt-field rounded-xl border border-line bg-card/80 p-3">
                <div className="receipt-muted text-xs text-muted">No:</div><b className="mt-1 block text-sm" dir="ltr">{receipt.receiptNo}</b>
              </div>
              <div className="receipt-field rounded-xl border border-line bg-card/80 p-3">
                <div className="receipt-muted text-xs text-muted">{t('tracking')}</div><b className="mt-1 block text-sm" dir="ltr">{receipt.tracking}</b>
              </div>
              <div className="receipt-field rounded-xl border border-line bg-card/80 p-3 sm:col-span-2">
                <div className="receipt-muted text-xs text-muted">{t('amount')}</div>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-2"><b className="text-lg" dir="ltr">{pkr(receipt.amount)}</b><StatusPill status={receipt.paymentStatus} /></div>
              </div>
              <div className="receipt-field rounded-xl border border-line bg-card/80 p-3 sm:col-span-2">
                <div className="receipt-muted text-xs text-muted">{t('payment')}</div><b className="mt-1 block text-sm">{receipt.method}</b>
              </div>
            </div>
          </div>
        </div>
      )}

      {isCustomer && b.status === 'Completed' && !b.reviewed && (
        <div className="card space-y-3">
          <h3 className="font-bold">{t('writeReview')}</h3>
          <div className="flex gap-1">{[1, 2, 3, 4, 5].map((n) => <button key={n} onClick={() => setRating(n)} aria-label={`${n}`}><Star className={`h-7 w-7 ${n <= rating ? 'fill-gold text-gold' : 'text-muted'}`} /></button>)}</div>
          <textarea className="input" rows={2} placeholder={t('comment')} value={comment} onChange={(e) => setComment(e.target.value)} />
          <button className="btn-primary w-full" onClick={review}>{t('sendReview')}</button>
        </div>
      )}
    </div>
  );
}
