import { useState } from 'react';
import { Camera, UserRound } from 'lucide-react';
import api from '../api';
import { useApp } from '../context/AppContext';

const MAX_FILE_SIZE = 5 * 1024 * 1024;

export default function ProfilePhoto() {
  const { t, user, setUser, toast, toastErr } = useApp();
  const [busy, setBusy] = useState(false);

  const uploadPhoto = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return toast(t('photoImageOnly'), 'error');
    if (file.size > MAX_FILE_SIZE) return toast(t('photoTooLarge'), 'error');

    const body = new FormData();
    body.append('avatar', file);
    setBusy(true);
    try {
      const { data } = await api.post('/auth/me/avatar', body);
      setUser(data.user);
      toast(t('photoUpdated'));
    } catch (error) {
      toastErr(error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card flex items-center gap-4">
      <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand/15 text-brand">
        {user.avatarUrl ? <img src={user.avatarUrl} alt={user.name} className="h-full w-full object-cover" /> : <UserRound className="h-9 w-9" />}
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="font-bold">{t('profilePhoto')}</h2>
        <p className="mt-1 text-xs text-muted">{t('photoHelp')}</p>
        <label className="btn-ghost mt-3 inline-flex cursor-pointer !px-3 !py-2 text-xs">
          <Camera className="h-3.5 w-3.5" />{busy ? t('uploading') : t('changePhoto')}
          <input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={uploadPhoto} />
        </label>
      </div>
    </section>
  );
}
