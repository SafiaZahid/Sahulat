import { Link } from 'react-router-dom';
import { BadgeCheck, Star } from 'lucide-react';
import { Wrench, Zap, Stethoscope, GraduationCap, Receipt, Snowflake, Sparkles, Car, Layers } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { pkr } from '../api';

export const CAT_ICONS = { plumber: Wrench, electrician: Zap, doctor: Stethoscope, tutor: GraduationCap, bills: Receipt, 'ac-repair': Snowflake, cleaner: Sparkles, mechanic: Car };
export const CatIcon = ({ slug, className = 'h-5 w-5' }) => {
  const I = CAT_ICONS[slug] || Layers;
  return <I className={className} />;
};

const STATUS_STYLE = {
  Requested: 'bg-gold/20 text-amber-600 dark:text-gold',
  Accepted: 'bg-sky/20 text-sky-600 dark:text-sky',
  'On the way': 'bg-brand/20 text-brand dark:text-violet-300',
  'In Progress': 'bg-mint/20 text-teal-600 dark:text-mint',
  Completed: 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400',
  Cancelled: 'bg-rose-500/20 text-rose-500',
  pending: 'bg-gold/20 text-amber-600 dark:text-gold',
  approved: 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400',
  rejected: 'bg-rose-500/20 text-rose-500',
  paid: 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400',
  unpaid: 'bg-gold/20 text-amber-600 dark:text-gold',
  refunded: 'bg-sky/20 text-sky-600 dark:text-sky',
  succeeded: 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400',
  failed: 'bg-rose-500/20 text-rose-500',
  processing: 'bg-gold/20 text-amber-600 dark:text-gold',
};

export function StatusPill({ status, kind }) {
  const { t } = useApp();
  const label = kind === 'booking' || STATUS_STYLE[status] && /^[A-Z]/.test(status) ? t('st_' + status) : t(status);
  return <span className={`pill ${STATUS_STYLE[status] || 'bg-card2 text-muted'}`}>{label}</span>;
}

export function VerifiedBadge({ small }) {
  const { t } = useApp();
  return (
    <span className={`pill bg-mint/20 text-teal-600 dark:text-mint ${small ? '!px-1.5 !py-0 text-[10px]' : ''}`}>
      <BadgeCheck className="h-3.5 w-3.5" /> {t('verified')}
    </span>
  );
}

export const Stars = ({ value = 0, count }) => (
  <span className="inline-flex items-center gap-1 text-xs text-muted">
    <Star className="h-3.5 w-3.5 fill-gold text-gold" />
    <b className="text-ink">{value ? Number(value).toFixed(1) : '–'}</b>
    {count !== undefined && <span>({count})</span>}
  </span>
);

export const Spinner = () => <div className="py-10 text-center text-sm text-muted">…</div>;
export const Empty = ({ text }) => <div className="card py-10 text-center text-sm text-muted">{text}</div>;

export function Section({ title, action, children }) {
  return (
    <section className="mt-6">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-bold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function BookingCard({ b, to, children, showProvider = true, showCustomer = false }) {
  const { t } = useApp();
  const inner = (
    <div className="card transition hover:border-brand">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/15 text-brand dark:text-violet-300"><CatIcon slug={b.category} /></span>
          <div>
            <div className="text-sm font-bold">{t('cat_' + b.category)}</div>
            <div className="text-xs text-muted">{b.tracking}</div>
          </div>
        </div>
        <StatusPill status={b.status} kind="booking" />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-muted">
        {showProvider && b.provider && <div>{b.provider.user?.name} {b.provider.status === 'approved' && <VerifiedBadge small />}</div>}
        {showCustomer && <div>{b.customer?.name}</div>}
        <div>{b.area || b.city}</div>
        <div>{b.scheduledDate} · {b.slotStart}</div>
        <div className="font-semibold text-ink">{pkr(b.price)} <StatusPill status={b.paymentStatus} /></div>
      </div>
      {children}
    </div>
  );
  return to ? <Link to={to} className="block">{inner}</Link> : inner;
}

export const fmtDateTime = (d) => new Date(d).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
export const fmtDate = (d) => new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
