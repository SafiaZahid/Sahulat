import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Bell, Home, CalendarCheck, Plus, Wallet, Sun, Moon, Languages, LogOut, LayoutDashboard, Users, Settings, CreditCard, ShieldCheck, Briefcase, UserCircle, Layers, Banknote, Zap, ListChecks, ShoppingBasket } from 'lucide-react';
import { useApp, DEMO, homeFor } from '../context/AppContext';
import { useState } from 'react';

export function Logo({ to }) {
  const { t } = useApp();
  return (
    <Link to={to || '/'} className="flex items-center gap-2 font-extrabold">
      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand text-white shadow-lg shadow-brand/40"><Zap className="h-4 w-4" /></span>
      <span className="text-lg">{t('appName')}</span>
    </Link>
  );
}

export function ThemeLang() {
  const { theme, toggleTheme, toggleLang, lang, t } = useApp();
  return (
    <>
      <button onClick={toggleLang} title={t('language')} className="btn-ghost !px-2.5 !py-2 text-xs"><Languages className="h-4 w-4" />{lang === 'en' ? 'اردو' : 'EN'}</button>
      <button onClick={toggleTheme} title={t('theme')} className="btn-ghost !px-2.5 !py-2" aria-label={t('theme')}>{theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}</button>
    </>
  );
}

// Quick-switch demo roles (also lives in the header so testers can hop between dashboards)
function DemoSwitch() {
  const { demoLogin, t, toastErr } = useApp();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const go = async (r) => {
    try { const u = await demoLogin(r); setOpen(false); nav(homeFor(u.role)); } catch (e) { toastErr(e); }
  };
  return (
    <div className="relative">
      <button onClick={() => setOpen((o) => !o)} className="btn-ghost !px-2.5 !py-2 text-xs" title={t('demoSwitch')}><Layers className="h-4 w-4" /></button>
      {open && (
        <div className="absolute end-0 z-40 mt-2 w-48 rounded-xl border border-line bg-card p-2 shadow-xl">
          <div className="px-2 pb-1 text-[11px] font-semibold uppercase text-muted">{t('demoSwitch')}</div>
          {Object.keys(DEMO).map((r) => (
            <button key={r} onClick={() => go(r)} className="block w-full rounded-lg px-2 py-2 text-start text-sm hover:bg-card2">{t('demo' + r[0].toUpperCase() + r.slice(1))}</button>
          ))}
        </div>
      )}
    </div>
  );
}

export function TopBar({ bellTo }) {
  const { unread, logout, user, t } = useApp();
  const nav = useNavigate();
  const profileTo = user.role === 'provider' ? '/provider/profile' : user.role === 'customer' ? '/app/profile' : null;
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2.5">
        <Logo to={homeFor(user.role)} />
        <div className="flex items-center gap-2">
          <ThemeLang />
          <DemoSwitch />
          {profileTo && <Link to={profileTo} className="btn-ghost !px-2.5 !py-2" aria-label={t('nProfile')} title={t('nProfile')}>
            {user.avatarUrl ? <img src={user.avatarUrl} alt="" className="h-4 w-4 rounded-full object-cover" /> : <UserCircle className="h-4 w-4" />}
          </Link>}
          <Link to={bellTo} className="btn-ghost relative !px-2.5 !py-2" aria-label={t('notifications')}>
            <Bell className="h-4 w-4" />
            {unread > 0 && <span className="absolute -end-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">{unread}</span>}
          </Link>
          <button onClick={() => { logout(); nav('/login'); }} className="btn-ghost !px-2.5 !py-2" title={t('logout')}><LogOut className="h-4 w-4" /></button>
        </div>
      </div>
    </header>
  );
}


function BottomNav({ items }) {
  const { lang } = useApp();

  return (
    <nav
      dir={lang === 'ur' ? 'rtl' : 'ltr'}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/95 backdrop-blur-xl"
    >
      <div className="mx-auto grid max-w-2xl items-end px-1 pb-2 pt-2" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map((item) => {
          const Icon = item.icon;

          if (item.center) {
            return (
              <NavLink
                key={item.to}
                to={item.to}
                aria-label={item.label}
                className="relative -mt-7 flex min-w-0 flex-col items-center gap-1"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand text-white shadow-lg shadow-brand/40 ring-4 ring-bg transition active:scale-95">
                  <Icon className="h-6 w-6" />
                </span>
                <span className="max-w-full truncate text-[10px] font-semibold text-brand">
                  {item.label}
                </span>
              </NavLink>
            );
          }

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `relative flex min-w-0 flex-col items-center justify-center gap-1 px-0.5 py-1 text-[10px] font-medium transition ${
                  isActive
                    ? 'text-brand dark:text-violet-300'
                    : 'text-muted'
                }`
              }
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="max-w-full truncate text-center">
                {item.label}
              </span>
              {item.badge > 0 && (
                <span className="absolute end-2 top-0 h-2 w-2 rounded-full bg-rose-500" />
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}

function DashboardSidebar({ items, cartCount = 0 }) {
  const { t, user } = useApp();
  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-e border-line bg-card/70 p-4 backdrop-blur md:flex">
      <div className="mb-8 px-2"><Logo to={user.role === 'provider' ? '/provider' : '/app'} /></div>
      <nav aria-label={t('dashboardNavigation')} className="space-y-1">
        {items.map(({ to, icon: Icon, key, end, count = 0 }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-brand text-white shadow-lg shadow-brand/30' : 'text-muted hover:bg-card2 hover:text-ink'}`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="flex-1">{t(key)}</span>
            {(to === '/app/bazar' ? cartCount : count) > 0 && <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-bold text-white">{to === '/app/bazar' ? cartCount : count}</span>}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto border-t border-line px-2 pt-4">
        <div className="truncate text-sm font-semibold">{user.name}</div>
        <div className="mt-1 text-xs capitalize text-muted">{t(user.role)}</div>
      </div>
    </aside>
  );
}



export function CustomerLayout() {
  const { t, unread, bazarCart } = useApp();
  const cartCount = bazarCart.reduce((count, item) => count + item.qty, 0);
  const items = [
    { to: '/app', end: true, icon: Home, key: 'nHome' },
    { to: '/app/services', icon: Plus, key: 'nBook' },
    { to: '/app/bookings', icon: CalendarCheck, key: 'nBookings' },
    { to: '/app/bazar', icon: ShoppingBasket, key: 'nBazar' },
    { to: '/app/wallet', icon: Wallet, key: 'nWallet' },
    { to: '/app/community', icon: Users, key: 'nCommunity' },
    { to: '/app/profile', icon: UserCircle, key: 'nProfile' },
    { to: '/app/notifications', icon: Bell, key: 'nAlerts', count: unread },
  ];

  return (
    <div className="min-h-screen md:flex">
      <DashboardSidebar items={items} cartCount={cartCount} />
      <div className="min-w-0 flex-1 pb-24 md:pb-0">
        <TopBar bellTo="/app/notifications" />
        <main className="mx-auto w-full max-w-6xl p-4 md:p-6"><Outlet /></main>
        <div className="md:hidden">
          <BottomNav items={[
            { to: '/app', end: true, icon: Home, label: t('nHome') },
            { to: '/app/bookings', icon: CalendarCheck, label: t('nBookings') },
            { to: '/app/services', icon: Plus, label: t('nBook'), center: true },
            { to: '/app/bazar', icon: ShoppingBasket, label: t('nBazar'), badge: cartCount },
            { to: '/app/wallet', icon: Wallet, label: t('nWallet') },
            { to: '/app/community', icon: Users, label: t('nCommunity') },
            { to: '/app/notifications', icon: Bell, label: t('nAlerts'), badge: unread },
          ]} />
        </div>
      </div>
    </div>
  );
}




export function ProviderLayout() {
  const { t, unread } = useApp();
  const items = [
    { to: '/provider', end: true, icon: Zap, key: 'nJobAlerts' },
    { to: '/provider/jobs', icon: Briefcase, key: 'nJobs' },
    { to: '/provider/profile', icon: UserCircle, key: 'nProfile' },
    { to: '/provider/earnings', icon: Banknote, key: 'nEarnings' },
    { to: '/provider/notifications', icon: Bell, key: 'nAlerts', count: unread },
  ];
  return (
    <div className="min-h-screen md:flex">
      <DashboardSidebar items={items} />
      <div className="min-w-0 flex-1 pb-24 md:pb-0">
        <TopBar bellTo="/provider/notifications" />
        <main className="mx-auto w-full max-w-6xl p-4 md:p-6"><Outlet /></main>
        <div className="md:hidden">
          <BottomNav items={[
            { to: '/provider', end: true, icon: Zap, label: t('nJobAlerts') },
            { to: '/provider/jobs', icon: Briefcase, label: t('nJobs') },
            { to: '/provider/profile', icon: UserCircle, label: t('nProfile') },
            { to: '/provider/earnings', icon: Banknote, label: t('nEarnings') },
            { to: '/provider/notifications', icon: Bell, label: t('nAlerts'), badge: unread },
          ]} />
        </div>
      </div>
    </div>
  );
}

const ADMIN_NAV = [
  ['/admin', LayoutDashboard, 'nDashboard', true],
  ['/admin/bookings', ListChecks, 'nBookings'],
  ['/admin/providers', ShieldCheck, 'nProviders'],
  ['/admin/users', Users, 'nUsers'],
  ['/admin/services', Layers, 'nServices'],
  ['/admin/payments', CreditCard, 'nPayments'],
  ['/admin/settings', Settings, 'nSettings'],
  ['/admin/community', Users, 'communityCare'],,
];

export function AdminLayout() {
  const { t, lang } = useApp();
  
  const link = (isActive) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-brand text-white shadow-lg shadow-brand/30' : 'text-muted hover:bg-card2 hover:text-ink'}`;
  return (
    <div dir={lang === 'ur' ? 'rtl' : 'ltr'} className="min-h-screen md:flex">
      <aside className="hidden w-60 shrink-0 flex-col gap-1 border-e border-line bg-card/70 p-4 backdrop-blur md:flex">
        <div className="mb-4"><Logo to="/admin" /></div>
        {ADMIN_NAV.map(([to, Icon, k, end]) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => link(isActive)}><Icon className="h-4 w-4" />{t(k)}</NavLink>
        ))}
      </aside>
      <div className="min-w-0 flex-1">
        <TopBar bellTo="/admin/notifications" />
        <div className="flex gap-1 overflow-x-auto border-b border-line px-3 py-2 md:hidden">
          {ADMIN_NAV.map(([to, Icon, k, end]) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${isActive ? 'bg-brand text-white' : 'bg-card2 text-muted'}`}><Icon className="h-3.5 w-3.5" />{t(k)}</NavLink>
          ))}
        </div>
        <main className="mx-auto max-w-6xl p-4 md:p-6"><Outlet /></main>
      </div>
    </div>
  );
}
