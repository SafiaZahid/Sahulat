import { useState } from 'react';
import { GraduationCap, HeartHandshake, Send, Stethoscope, Users } from 'lucide-react';
import api from '../api';
import { useApp } from '../context/AppContext';

const KINDS = [
  { id: 'ElderCare', title: 'communityElderCare', description: 'communityElderCareDescription', icon: Users },
  { id: 'HealthAccess', title: 'communityHealthAccess', description: 'communityHealthAccessDescription', icon: Stethoscope },
  { id: 'LearnTogether', title: 'communityLearnTogether', description: 'communityLearnTogetherDescription', icon: GraduationCap },
  { id: 'CommunityHelp', title: 'communityOtherHelp', description: 'communityOtherHelpDescription', icon: HeartHandshake },
];

export default function CommunityCare() {
  const { t, lang, toast, toastErr } = useApp();
  const [kind, setKind] = useState('ElderCare');
  const [details, setDetails] = useState('');
  const [area, setArea] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      await api.post('/community', { kind, details, area });
      setSent(true);
      setDetails('');
      toast(t('communitySubmitted'));
    } catch (error) {
      toastErr(error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div dir={lang === 'ur' ? 'rtl' : 'ltr'} className="space-y-5">
      <div>
        <span className="pill bg-emerald-500/15 text-emerald-500">{t('communityTag')}</span>
        <h1 className="mt-3 text-2xl font-black">{t('communityTitle')}</h1>
        <p className="mt-2 text-sm leading-6 text-muted">{t('communityDescription')}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {KINDS.map(({ id, title, description, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-pressed={kind === id}
            onClick={() => setKind(id)}
            className={`card text-start transition ${kind === id ? 'border-brand ring-2 ring-brand/20' : ''}`}
          >
            <Icon className="h-6 w-6 text-brand" />
            <h2 className="mt-3 font-bold">{t(title)}</h2>
            <p className="mt-1 text-xs leading-5 text-muted">{t(description)}</p>
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="card space-y-3">
        <h2 className="font-bold">{t('communityRequestTitle')}</h2>
        <div>
          <label className="label" htmlFor="community-area">{t('communityArea')}</label>
          <input
            id="community-area"
            className="input"
            value={area}
            onChange={(event) => { setArea(event.target.value); setSent(false); }}
            required
            maxLength={120}
            placeholder={t('communityAreaPlaceholder')}
          />
        </div>
        <div>
          <label className="label" htmlFor="community-details">{t('communityDetails')}</label>
          <textarea
            id="community-details"
            className="input"
            rows={4}
            maxLength={800}
            value={details}
            onChange={(event) => { setDetails(event.target.value); setSent(false); }}
            required
            placeholder={t('communityDetailsPlaceholder')}
          />
        </div>
        <button disabled={busy} className="btn-primary w-full">
          <Send className="h-4 w-4" />{busy ? t('communitySubmitting') : t('communitySubmit')}
        </button>
        {sent && <p role="status" className="text-xs text-emerald-500">{t('communitySubmitted')}</p>}
      </form>
    </div>
  );
}
