import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { ShieldCheck } from 'lucide-react';
import api from '../api';
import { useApp } from '../context/AppContext';
import { Logo, ThemeLang } from '../components/Layouts';
import { BookingTimeline } from './BookingDetail';
import { CatIcon, Spinner, StatusPill, VerifiedBadge } from '../components/ui';

// Public, PII-free tracking page (target of the receipt QR code)
export default function Track() {
  const { tracking } = useParams();
  const { t } = useApp();
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api.get(`/public/track/${tracking}`).then((r) => setD(r.data)).catch((e) => setErr(e.response?.data?.message || 'Error')); }, [tracking]);
  return (
    <div className="mx-auto max-w-md px-4 py-5">
      <div className="mb-5 flex items-center justify-between"><Logo /><div className="flex gap-2"><ThemeLang /></div></div>
      <h1 className="text-xl font-extrabold">{t('trackTitle')}</h1>
      <p className="mb-4 mt-1 flex items-center gap-1.5 text-xs text-muted"><ShieldCheck className="h-3.5 w-3.5" />{t('trackNote')}</p>
      {err ? <div className="card text-center text-rose-500">{err}</div> : !d ? <Spinner /> : (
        <div className="space-y-4">
          <div className="card">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/15 text-brand"><CatIcon slug={d.category} /></span><div><div className="font-bold">{t('cat_' + d.category)}</div><div className="text-xs text-muted" dir="ltr">{d.tracking}</div></div></div>
              <StatusPill status={d.status} kind="booking" />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted"><span>{d.city}</span><span>· {d.scheduledDate}</span>{d.providerVerified && <VerifiedBadge small />}<StatusPill status={d.paymentStatus} /></div>
          </div>
          <div className="card"><BookingTimeline status={d.status} history={d.history} /></div>
          <div className="flex justify-center"><div className="rounded-xl bg-white p-2"><QRCodeSVG value={window.location.href} size={90} /></div></div>
        </div>
      )}
      <div className="mt-6 text-center text-sm"><Link to="/login" className="font-semibold text-brand">Sahulat</Link></div>
    </div>
  );
}
