import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Volume2, Send, Sparkles, X } from 'lucide-react';
import { pkr } from '../api';
import { useApp } from '../context/AppContext';
import { PRODUCTS } from '../data/bazarProducts';

const PRICE_QUESTION = /(price|prices|cost|how\s*much|rate|qeemat|keemat|kitne|kitna|kitnay|daam|قیمت|دام|کتنے|کتنا|ریٹ)/i;
const normalize = (value) => value.toLowerCase().replace(/[^\w\u0600-\u06FF]+/g, ' ').trim();

function findProduct(query) {
  const normalizedQuery = ` ${normalize(query)} `;
  return PRODUCTS.find((product) => [product.name.en, product.name.ur, ...product.aliases].some((alias) => {
    const normalizedAlias = normalize(alias);
    return normalizedAlias && normalizedQuery.includes(` ${normalizedAlias} `);
  }));
}

function format(template, values) {
  return Object.entries(values).reduce((result, [key, value]) => result.replace(`{${key}}`, value), template);
}

function getAnswer(query, lang, t) {
  const product = findProduct(query);
  if (product) {
    return format(t('saathiProductPrice'), {
      name: product.name[lang] || product.name.en,
      detail: product.detail[lang] || product.detail.en,
      price: pkr(product.price),
    });
  }

  if (PRICE_QUESTION.test(query)) return t('saathiPriceNotFound');

  const normalizedQuery = normalize(query);
  if (/plumb|electric|پلمبر|الیکٹر/.test(normalizedQuery)) return t('saathiHomeHelp');
  if (/doctor|clinic|health|ڈاکٹر|طبی/.test(normalizedQuery)) return t('saathiHealthHelp');
  if (/tutor|teacher|تعلیم|استاد/.test(normalizedQuery)) return t('saathiTutorHelp');
  if (/elder|old|بزرگ/.test(normalizedQuery)) return t('saathiElderHelp');
  if (/karachi|کراچی/.test(normalizedQuery)) return t('saathiAreaHelp');
  return t('saathiGeneral');
}

export default function Saathi() {
  const { lang, t, toast } = useApp();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [answer, setAnswer] = useState('');
  const [listening, setListening] = useState(false);
  const rec = useRef(null);

  const start = () => {
    if (listening) {
      rec.current?.stop();
      return;
    }

    const Recognition = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!Recognition) {
      toast(t('saathiVoiceUnsupported'), 'error');
      return;
    }

    const recognition = new Recognition();
    rec.current = recognition;
    recognition.lang = lang === 'ur' ? 'ur-PK' : 'en-PK';
    recognition.interimResults = false;
    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    recognition.onresult = (event) => setText(event.results[0][0].transcript);
    recognition.start();
  };

  useEffect(() => () => {
    try { rec.current?.stop(); } catch {}
  }, []);

  const submit = () => {
    const query = text.trim();
    if (!query) return;
    setAnswer(getAnswer(query, lang, t));
  };

  const speak = () => {
    if (!answer) return;
    if (!window.speechSynthesis) {
      toast(t('saathiVoiceUnsupported'), 'error');
      return;
    }
    const utterance = new SpeechSynthesisUtterance(answer);
    utterance.lang = lang === 'ur' ? 'ur-PK' : 'en-PK';
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="fixed bottom-24 right-4 end-auto z-40 md:bottom-6 md:right-6">
      {open && (
        <div className="mb-3 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-line bg-card p-4 shadow-2xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold">
              <span className="rounded-xl bg-brand/15 p-2 text-brand"><Sparkles className="h-4 w-4" /></span>
              {t('saathiTitle')}
            </div>
            <button onClick={() => setOpen(false)} aria-label={t('saathiClosePanel')}><X className="h-4 w-4" /></button>
          </div>
          <p className="mt-2 text-xs leading-5 text-muted">{t('saathiIntro')}</p>
          <div className="mt-3 flex gap-2">
            <input
              className="input min-w-0"
              value={text}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => event.key === 'Enter' && submit()}
              placeholder={t('saathiPlaceholder')}
              aria-label={t('saathiPlaceholder')}
            />
            <button className="btn-primary !px-3" onClick={submit} aria-label={t('submit')}><Send className="h-4 w-4" /></button>
          </div>
          <div className="mt-2 flex gap-2">
            <button className={`btn-ghost flex-1 ${listening ? 'border-rose-500 text-rose-500' : ''}`} onClick={start}>
              {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              {listening ? t('saathiListening') : t('saathiSpeak')}
            </button>
            <button className="btn-ghost flex-1" onClick={speak} disabled={!answer}>
              <Volume2 className="h-4 w-4" />{t('saathiReadAloud')}
            </button>
          </div>
          {answer && <div role="status" aria-live="polite" dir={lang === 'ur' ? 'rtl' : 'ltr'} className="mt-3 rounded-xl bg-card2 p-3 text-sm leading-6">{answer}</div>}
        </div>
      )}
      <button onClick={() => setOpen((value) => !value)} className="flex h-14 w-14 items-center justify-center rounded-full bg-brand text-white shadow-xl shadow-brand/40 ring-4 ring-bg" aria-label={t(open ? 'saathiClose' : 'saathiOpen')}>
        <Mic className="h-6 w-6" />
      </button>
    </div>
  );
}
