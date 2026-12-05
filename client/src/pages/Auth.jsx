import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { User, Briefcase, ShieldCheck, Info } from 'lucide-react';
import { useApp, homeFor } from '../context/AppContext';
import { Logo, ThemeLang } from '../components/Layouts';

function Shell({ children }) {
  const { t } = useApp();
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col px-4 py-5">
      <div className="mb-6 flex items-center justify-between"><Logo /><div className="flex gap-2"><ThemeLang /></div></div>
      <p className="mb-6 text-sm text-muted">{t('tagline')}</p>
      {children}
      <p className="mt-6 flex items-start gap-2 text-xs text-muted"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />{t('simNote')}</p>
    </div>
  );
}

export function Login() {
  const { t, user, ready, login, demoLogin, toastErr } = useApp();
  const nav = useNavigate();
  const { register, handleSubmit, setValue, formState: { isSubmitting } } = useForm();
  const [busy, setBusy] = useState('');
  if (ready && user) return <Navigate to={homeFor(user.role)} replace />;

  const submit = async (d) => {
    try { nav(homeFor((await login(d.email, d.password)).role)); } catch (e) { toastErr(e); }
  };
  const demo = async (role) => {
    setBusy(role);
    try { nav(homeFor((await demoLogin(role)).role)); } catch (e) { toastErr(e); setBusy(''); }
  };
  const DEMOS = [
    ['customer', User, 'demoCustomer', 'demoCustomerTip', 'customer@sahulat.pk'],
    ['provider', Briefcase, 'demoProvider', 'demoProviderTip', 'provider@sahulat.pk'],
    ['admin', ShieldCheck, 'demoAdmin', 'demoAdminTip', 'admin@sahulat.pk'],
  ];

  return (
    <Shell>
      <div className="card border-brand/40 bg-gradient-to-br from-brand/15 to-transparent">
        <div className="flex items-center justify-between">
          <h2 className="font-bold">{t('demoTitle')}</h2>
          <span className="pill bg-mint/20 text-teal-600 dark:text-mint">Demo</span>
        </div>
        <p className="mb-3 mt-1 text-xs text-muted">{t('demoHint')}</p>
        <div className="grid w-full min-w-0 gap-2">
          {DEMOS.map(([role, Icon, label, tip, email]) => (
            <button key={role} disabled={!!busy} onClick={() => demo(role)} title={tip && t(tip)} className="flex w-full min-w-0 items-center gap-3 rounded-xl border border-line bg-card px-3 py-2.5 text-start transition hover:border-brand active:scale-[.99] disabled:opacity-60">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand/15 text-brand dark:text-violet-300"><Icon className="h-4 w-4" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{t(label)}{busy === role && ' …'}</span>
                <span className="block truncate text-xs text-muted">{t(tip)}</span>
              </span>
              <span className="hidden shrink-0 text-[11px] text-muted md:block" dir="ltr">{email}</span>
            </button>
          ))}
        </div>
        <div className="mt-2 text-[11px] text-muted" dir="ltr">Password: Demo@1234</div>
      </div>

      <form onSubmit={handleSubmit(submit)} className="card mt-4 space-y-3">
        <h2 className="font-bold">{t('login')}</h2>
        <div><label className="label">{t('email')}</label><input className="input" type="email" dir="ltr" {...register('email', { required: true })} /></div>
        <div><label className="label">{t('password')}</label><input className="input" type="password" dir="ltr" {...register('password', { required: true })} /></div>
        <button className="btn-primary w-full" disabled={isSubmitting}>{t('signIn')}</button>
        <div className="flex gap-2 text-xs">
          {DEMOS.map(([role, , , , email]) => (
            <button key={role} type="button" className="text-brand underline-offset-2 hover:underline" onClick={() => { setValue('email', email); setValue('password', 'Demo@1234'); }}>{role}</button>
          ))}
        </div>
        <p className="text-center text-sm text-muted">{t('noAccount')} <Link to="/register" className="font-semibold text-brand">{t('signUp')}</Link></p>
      </form>
    </Shell>
  );
}

export function Register() {
  const { t, register: signup, toastErr } = useApp();
  const nav = useNavigate();
  const { register, handleSubmit, watch, formState: { isSubmitting } } = useForm({ defaultValues: { role: 'customer', city: 'Karachi' } });
  const role = watch('role');
  const submit = async (d) => {
    try { nav(homeFor((await signup(d)).role)); } catch (e) { toastErr(e); }
  };
  return (
    <Shell>
      <form onSubmit={handleSubmit(submit)} className="card space-y-3">
        <h2 className="font-bold">{t('register')}</h2>
        <div><label className="label">{t('role')}</label>
          <select className="input" {...register('role')}>
            <option value="customer">{t('customer')}</option><option value="provider">{t('provider')}</option><option value="admin">{t('admin')}</option>
          </select></div>
        <div><label className="label">{t('name')}</label><input className="input" {...register('name', { required: true })} /></div>
        <div><label className="label">{t('email')}</label><input className="input" type="email" dir="ltr" {...register('email', { required: true })} /></div>
        <div><label className="label">{t('password')} (8+)</label><input className="input" type="password" dir="ltr" {...register('password', { required: true, minLength: 8 })} /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">{t('phone')}</label><input className="input" dir="ltr" {...register('phone')} /></div>
          <div><label className="label">{t('city')}</label><input className="input" {...register('city')} /></div>
        </div>
        <div><label className="label">{t('area')}</label><input className="input" {...register('area')} /></div>
        {role === 'admin' && <div><label className="label">{t('adminCode')}</label><input className="input" dir="ltr" {...register('adminInviteCode', { required: true })} /></div>}
        <button className="btn-primary w-full" disabled={isSubmitting}>{t('signUp')}</button>
        <p className="text-center text-sm text-muted">{t('haveAccount')} <Link to="/login" className="font-semibold text-brand">{t('login')}</Link></p>
      </form>
    </Shell>
  );
}
