import { useEffect, useState } from 'react';
import api from '../api';
import { useApp } from '../context/AppContext';
import ProfilePhoto from '../components/ProfilePhoto';

export default function CustomerProfile() {
  const { t, user, setUser, toast, toastErr } = useApp();
  const [form, setForm] = useState({ name: user.name || '', phone: user.phone || '', city: user.city || '', area: user.area || '' });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setForm({ name: user.name || '', phone: user.phone || '', city: user.city || '', area: user.area || '' });
  }, [user]);

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.patch('/auth/me', form);
      setUser(data.user);
      toast(t('profileUpdated'));
    } catch (error) {
      toastErr(error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold">{t('nProfile')}</h1>
        <p className="mt-1 text-sm text-muted">{t('profileDescription')}</p>
      </div>
      <ProfilePhoto />
      <form className="card space-y-4" onSubmit={save}>
        <h2 className="font-bold">{t('profileDetails')}</h2>
        <div>
          <label className="label" htmlFor="profile-name">{t('name')}</label>
          <input id="profile-name" className="input" value={form.name} onChange={(event) => update('name', event.target.value)} required maxLength={80} />
        </div>
        <div>
          <label className="label" htmlFor="profile-email">{t('email')}</label>
          <input id="profile-email" className="input" type="email" value={user.email} disabled dir="ltr" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="profile-phone">{t('phone')}</label>
            <input id="profile-phone" className="input" value={form.phone} onChange={(event) => update('phone', event.target.value)} dir="ltr" />
          </div>
          <div>
            <label className="label" htmlFor="profile-city">{t('city')}</label>
            <input id="profile-city" className="input" value={form.city} onChange={(event) => update('city', event.target.value)} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="profile-area">{t('area')}</label>
          <input id="profile-area" className="input" value={form.area} onChange={(event) => update('area', event.target.value)} />
        </div>
        <button className="btn-primary w-full sm:w-auto" disabled={busy}>{busy ? t('saving') : t('save')}</button>
      </form>
    </div>
  );
}
