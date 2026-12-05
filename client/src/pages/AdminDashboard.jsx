import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CalendarCheck, Banknote, ShieldCheck, Briefcase, Info } from 'lucide-react';
import api, { pkr } from '../api';
import { useApp, useRefresh } from '../context/AppContext';
import { Spinner, StatusPill } from '../components/ui';

const COLORS = ['#7c4dff', '#2dd4bf', '#fbbf24', '#38bdf8', '#f472b6', '#34d399', '#a78bfa', '#fb923c'];

export function Kpi({ icon: Icon, label, value, tone = 'brand' }) {
  const tones = { brand: 'bg-brand/15 text-brand dark:text-violet-300', mint: 'bg-mint/15 text-teal-600 dark:text-mint', gold: 'bg-gold/15 text-amber-600 dark:text-gold', sky: 'bg-sky/15 text-sky-600 dark:text-sky' };
  return (
    <div className="card flex items-center gap-3">
      <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${tones[tone]}`}><Icon className="h-5 w-5" /></span>
      <div><div className="text-xs text-muted">{label}</div><div className="text-xl font-extrabold">{value}</div></div>
    </div>
  );
}

function BarList({ rows }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <div className="space-y-2.5">{rows.map((r, i) => (
      <div key={r.name}><div className="mb-1 flex justify-between text-xs"><span>{r.label || r.name}</span><b>{r.count}</b></div>
        <div className="h-2 rounded-full bg-card2"><div className="h-2 rounded-full" style={{ width: `${(r.count / max) * 100}%`, background: COLORS[i % COLORS.length] }} /></div></div>
    ))}</div>
  );
}

export default function AdminDashboard() {
  const { t, theme } = useApp();
  const [s, setS] = useState(null);
  const [recent, setRecent] = useState([]);
  useRefresh(() => {
    api.get('/admin/stats').then((r) => setS(r.data));
    api.get('/admin/bookings').then((r) => setRecent(r.data.bookings.slice(0, 6)));
  });
  if (!s) return <Spinner />;
  const muted = theme === 'dark' ? '#9aa0cd' : '#646a8c';
  const grid = theme === 'dark' ? '#383a78' : '#dee1f2';
  const tip = { background: theme === 'dark' ? '#1c1d4a' : '#fff', border: `1px solid ${grid}`, borderRadius: 12, color: theme === 'dark' ? '#ecefff' : '#141632' };
  const k = s.kpis;
  const cats = s.byCategory.map((c) => ({ ...c, label: t('cat_' + c.name) }));
  const stat = s.byStatus.map((c) => ({ ...c, label: t('st_' + c.name) }));
  const trend = s.trend.map((d) => ({ ...d, label: d.date.slice(5) }));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">{t('nDashboard')}</h1>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi icon={CalendarCheck} label={t('kBookings')} value={k.totalBookings} />
        <Kpi icon={ShieldCheck} label={t('kPending')} value={k.pendingVerifications} tone="gold" />
        <Kpi icon={Briefcase} label={t('kProviders')} value={k.activeProviders} tone="sky" />
        <Kpi icon={Banknote} label={t('kRevenue')} value={pkr(k.revenue)} tone="mint" />
      </div>
      <p className="flex items-center gap-1.5 text-xs text-muted"><Info className="h-3.5 w-3.5" />{t('simNote')}</p>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <h3 className="mb-3 text-sm font-bold">{t('trend')}</h3>
          <div className="h-64" dir="ltr">
            <ResponsiveContainer>
              <AreaChart data={trend}>
                <defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7c4dff" stopOpacity={0.5} /><stop offset="100%" stopColor="#7c4dff" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid stroke={grid} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: muted, fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis yAxisId="l" allowDecimals={false} tick={{ fill: muted, fontSize: 11 }} tickLine={false} axisLine={false} width={28} />
                <YAxis yAxisId="r" orientation="right" tick={{ fill: muted, fontSize: 11 }} tickLine={false} axisLine={false} width={48} />
                <Tooltip contentStyle={tip} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area yAxisId="l" type="monotone" dataKey="bookings" name={t('nBookings')} stroke="#7c4dff" strokeWidth={2.5} fill="url(#g1)" />
                <Area yAxisId="r" type="monotone" dataKey="revenue" name={`${t('kRevenue')} (PKR)`} stroke="#2dd4bf" strokeWidth={2} fill="none" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card">
          <h3 className="mb-3 text-sm font-bold">{t('byCategory')}</h3>
          <div className="h-64" dir="ltr">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={cats} dataKey="count" nameKey="label" innerRadius={50} outerRadius={85} paddingAngle={3} stroke="none">{cats.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie>
                <Tooltip contentStyle={tip} /><Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="card"><h3 className="mb-3 text-sm font-bold">{t('byStatus')}</h3><BarList rows={stat} /></div>
        <div className="card"><h3 className="mb-3 text-sm font-bold">{t('byArea')}</h3><BarList rows={s.byArea} /></div>
        <div className="card"><h3 className="mb-3 text-sm font-bold">{t('byCity')}</h3><BarList rows={s.byCity} /></div>
      </div>

      <div className="card !p-0 overflow-x-auto">
        <div className="flex items-center justify-between px-4 pt-4"><h3 className="text-sm font-bold">{t('nBookings')}</h3><Link to="/admin/bookings" className="text-xs font-semibold text-brand">{t('viewAll')}</Link></div>
        <table className="mt-2 w-full"><thead><tr><th className="th">{t('tracking')}</th><th className="th">{t('customer1')}</th><th className="th">{t('status')}</th><th className="th">{t('payment')}</th><th className="th">{t('amount')}</th></tr></thead>
          <tbody className="divide-y divide-line">{recent.map((b) => (
            <tr key={b._id}><td className="td font-semibold" dir="ltr">{b.tracking}</td><td className="td">{b.customer?.name}</td><td className="td"><StatusPill status={b.status} kind="booking" /></td><td className="td"><StatusPill status={b.paymentStatus} /></td><td className="td">{pkr(b.price)}</td></tr>
          ))}</tbody></table>
      </div>
    </div>
  );
}
