import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import {
  ArrowRight, ShieldCheck, Sparkles, Users, Mic, HeartHandshake, Star,
  Wrench, GraduationCap, Stethoscope, Zap, CheckCircle2
} from 'lucide-react';
import { Logo, ThemeLang } from '../components/Layouts';
import { useApp } from '../context/AppContext';
import api from '../api';

const content = {
  en: {
    services: 'Services',
    pillarsNav: 'Our four pillars',
    about: 'About',
    reviews: 'Reviews',
    login: 'Login',
    tag: 'Everyday help, made simple',
    title: 'Your everyday services.',
    trusted: 'One trusted place.',
    description: 'From home repairs and tutoring to healthcare access and community support, Sahulat helps people in Pakistan find the right help with confidence.',
    start: 'Get started',
    discover: 'Discover Sahulat',
    verified: 'Verified professionals',
    simple: 'Simple booking',
    language: 'Urdu + English',
    helper: 'SAHULAT • YOUR LOCAL HELPER',
    question: 'What do you need today?',
    home: 'Home services',
    repairs: 'Repairs & maintenance',
    health: 'Healthcare',
    appointments: 'Find appointments',
    tutoring: 'Tutoring',
    learning: 'Learn together',
    community: 'Community',
    support: 'Support nearby',
    meet: 'Meet Sahulat Saathi',
    meetText: 'Tell us what you need in your own words. Get guided help in Urdu or English.',
    platform: 'One platform, many everyday needs',
    realLife: 'Help for real life',
    homeDesc: 'Plumbers, electricians and trusted local experts',
    healthDesc: 'Discover accessible health appointments',
    tutorDesc: 'Find learning support for every age',
    communityDesc: 'Request help and connect with local support',
    people: 'Built around people',
    fourPillars: 'Four pillars that make Sahulat different',
    pillarsDesc: 'More than a directory. A service experience designed around access, trust and everyday convenience.',
    trustTag: 'Trust & safety',
    trustText: 'Verified providers, transparent booking timelines and safer service experiences.',
    matchTag: 'Better matches',
    matchText: 'Find providers using service fit, availability, ratings, area and transparent pricing.',
    peopleTag: 'People first',
    peopleText: 'Connect families with elder support, healthcare access, affordable learning and local help.',
    voiceTag: 'Voice + AI assistance',
    voiceText: 'Speak or type in Urdu, English or Roman Urdu to get guided help with everyday bookings.',
    feedback: 'Customer feedback & provider ratings',
    honest: 'Trust grows through honest experiences.',
    feedbackText: 'Explore feedback shared after completed bookings.',
    readReviews: 'Read customer reviews',
    customerReview: 'Customer review',
    providerRating: 'Provider rating',
    ratings: 'ratings',
    reviewLoading: 'Loading community reviews…',
    reviewUnavailable: 'Customer reviews are temporarily unavailable.',
    reviewUnavailableHint: 'Please try again later.',
    reviewEmpty: 'No customer reviews have been shared yet. Customers can review a provider after a completed booking.',
    reviewFallback: 'A customer left a rating after a completed booking.',
    difference: 'A little help can make a big difference.',
    joinText: 'Join a simpler, more connected way to access everyday services and support.',
    create: 'Create your account',
    footer: 'Everyday help, with care.',
    aboutTitle: 'Making everyday help easier to find, safer to book and more accessible.',
    aboutText: 'Sahulat is a Pakistani everyday-services platform designed to connect customers with service providers and community support through guided discovery, transparent bookings and simple digital tools.',
    purpose: 'Our purpose',
    purposeText: 'Reduce the friction of finding reliable everyday services.',
    approach: 'Our approach',
    approachText: 'Combine human-centered design, provider verification and smart recommendations.',
    promise: 'Our promise',
    promiseText: 'Make the experience clear, inclusive and accessible in Urdu and English.',
    join: 'Join Sahulat',
    homeNav: 'Home'
  },
  ur: {
    services: 'خدمات',
    pillarsNav: 'ہمارے چار بنیادی ستون',
    about: 'ہمارے بارے میں',
    reviews: 'صارفین کی آراء',
    login: 'لاگ اِن',
    tag: 'روزمرہ کی مدد، اب آسان',
    title: 'آپ کی روزمرہ کی خدمات۔',
    trusted: 'ایک قابلِ اعتماد جگہ۔',
    description: 'گھر کی مرمت، ٹیوشن، صحت کی سہولیات اور کمیونٹی سپورٹ کے لیے سہولت آپ کو پاکستان میں درست مدد تلاش کرنے میں مدد دیتا ہے۔',
    start: 'شروع کریں',
    discover: 'سہولت دریافت کریں',
    verified: 'تصدیق شدہ ماہرین',
    simple: 'آسان بکنگ',
    language: 'اردو + انگریزی',
    helper: 'سہولت • آپ کا مقامی مددگار',
    question: 'آج آپ کو کس چیز کی ضرورت ہے؟',
    home: 'گھر کی خدمات',
    repairs: 'مرمت اور دیکھ بھال',
    health: 'صحت کی سہولیات',
    appointments: 'اپائنٹمنٹ تلاش کریں',
    tutoring: 'ٹیوشن',
    learning: 'مل کر سیکھیں',
    community: 'کمیونٹی',
    support: 'قریبی مدد',
    meet: 'سہولت ساتھی سے ملیں',
    meetText: 'ہمیں اپنے الفاظ میں بتائیں کہ آپ کو کیا چاہیے۔ اردو یا انگریزی میں رہنمائی حاصل کریں۔',
    platform: 'ایک پلیٹ فارم، روزمرہ کی کئی ضروریات',
    realLife: 'زندگی کے لیے مدد',
    homeDesc: 'پلمبر، الیکٹریشن اور قابلِ اعتماد مقامی ماہرین',
    healthDesc: 'آسانی سے صحت کی اپائنٹمنٹ تلاش کریں',
    tutorDesc: 'ہر عمر کے لیے تعلیمی مدد حاصل کریں',
    communityDesc: 'مدد کی درخواست کریں اور مقامی لوگوں سے جڑیں',
    people: 'لوگوں کو ترجیح',
    fourPillars: 'سہولت کے چار منفرد ستون',
    pillarsDesc: 'صرف ایک ڈائریکٹری نہیں، بلکہ اعتماد، رسائی اور روزمرہ سہولت پر مبنی خدمات کا تجربہ۔',
    trustTag: 'اعتماد اور تحفظ',
    trustText: 'تصدیق شدہ سروس فراہم کرنے والے، واضح بکنگ اور محفوظ خدمات۔',
    matchTag: 'بہتر انتخاب',
    matchText: 'خدمت، دستیابی، ریٹنگ، علاقے اور واضح قیمتوں کے مطابق فراہم کنندگان تلاش کریں۔',
    peopleTag: 'لوگ سب سے پہلے',
    peopleText: 'خاندانوں کو بزرگوں کی مدد، صحت کی سہولیات، سستی تعلیم اور مقامی مدد سے جوڑیں۔',
    voiceTag: 'آواز اور AI معاونت',
    voiceText: 'اردو، انگریزی یا رومن اردو میں بات کریں یا لکھیں اور بکنگ کے لیے رہنمائی حاصل کریں۔',
    feedback: 'صارفین کی آراء اور فراہم کنندگان کی ریٹنگ',
    honest: 'اعتماد اچھے تجربات سے بڑھتا ہے۔',
    feedbackText: 'مکمل بکنگ کے بعد صارفین کی آراء دیکھیں۔',
    readReviews: 'صارفین کی آراء پڑھیں',
    customerReview: 'صارف کا ریویو',
    providerRating: 'فراہم کنندہ کی ریٹنگ',
    ratings: 'ریٹنگز',
    reviewLoading: 'کمیونٹی کے ریویوز لوڈ ہو رہے ہیں…',
    reviewUnavailable: 'صارفین کے ریویوز عارضی طور پر دستیاب نہیں۔',
    reviewUnavailableHint: 'براہ کرم کچھ دیر بعد دوبارہ کوشش کریں۔',
    reviewEmpty: 'ابھی تک کوئی ریویو موجود نہیں۔ مکمل بکنگ کے بعد صارف فراہم کنندہ کو ریٹ کر سکتے ہیں۔',
    reviewFallback: 'ایک صارف نے مکمل بکنگ کے بعد ریٹنگ دی۔',
    difference: 'تھوڑی سی مدد بڑا فرق پیدا کر سکتی ہے۔',
    joinText: 'روزمرہ کی خدمات اور مدد حاصل کرنے کا آسان اور مربوط طریقہ اپنائیں۔',
    create: 'اپنا اکاؤنٹ بنائیں',
    footer: 'روزمرہ کی مدد، خیال کے ساتھ۔',
    aboutTitle: 'روزمرہ کی مدد تلاش کرنا آسان، بکنگ محفوظ اور خدمات قابلِ رسائی بنانا۔',
    aboutText: 'سہولت پاکستان کا ایک روزمرہ خدمات کا پلیٹ فارم ہے جو صارفین کو سروس فراہم کرنے والوں اور کمیونٹی سپورٹ سے جوڑتا ہے۔',
    purpose: 'ہمارا مقصد',
    purposeText: 'قابلِ اعتماد روزمرہ خدمات تلاش کرنے کے عمل کو آسان بنانا۔',
    approach: 'ہمارا طریقہ',
    approachText: 'انسانی ضروریات کے مطابق ڈیزائن، فراہم کنندگان کی تصدیق اور بہتر تجاویز۔',
    promise: 'ہمارا وعدہ',
    promiseText: 'اردو اور انگریزی میں واضح، آسان اور سب کے لیے قابلِ رسائی تجربہ فراہم کرنا۔',
    join: 'سہولت سے جڑیں',
    homeNav: 'ہوم'
  }
};

const pillarIcons = [ShieldCheck, Sparkles, HeartHandshake, Mic];

export function Landing() {
  const hero = useRef(null);
  const { user, lang } = useApp();
  const [reviewState, setReviewState] = useState({ status: 'loading', reviews: [] });
  const t = content[lang] || content.en;

  const pillars = [
    { icon: pillarIcons[0], title: 'TrustShield', tag: t.trustTag, text: t.trustText },
    { icon: pillarIcons[1], title: 'SmartMatch', tag: t.matchTag, text: t.matchText },
    { icon: pillarIcons[2], title: 'CommunityCare', tag: t.peopleTag, text: t.peopleText },
    { icon: pillarIcons[3], title: 'Sahulat Saathi', tag: t.voiceTag, text: t.voiceText }
  ];

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.hero-copy > *', {
        y: 28, opacity: 0, duration: .75, stagger: .12, ease: 'power3.out'
      });
      gsap.from('.hero-visual', {
        x: 35, opacity: 0, duration: 1, delay: .2, ease: 'power3.out'
      });

    }, hero);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    let active = true;
    api.get('/reviews/public')
      .then(({ data }) => { if (active) setReviewState({ status: 'ready', reviews: data.reviews || [] }); })
      .catch(() => { if (active) setReviewState({ status: 'error', reviews: [] }); });
    return () => { active = false; };
  }, []);

  return (
    <div ref={hero} dir={lang === 'ur' ? 'rtl' : 'ltr'} className="public-glow min-h-screen overflow-hidden">
      <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <Logo to="/" />
          <nav className="hidden items-center gap-7 text-sm text-muted md:flex">
            <a href="#pillars" className="hover:text-brand">
              {t.pillarsNav}
            </a>
            <a href="#pillars" className="hover:text-brand">{t.pillarsNav}</a>
            <Link to="/about" className="hover:text-brand">{t.about}</Link>
            <Link to="/reviews" className="hover:text-brand">{t.reviews}</Link>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeLang />
            <Link
              to={user ? (user.role === 'admin' ? '/admin' : user.role === 'provider' ? '/provider' : '/app') : '/login'}
              className="btn-primary !px-4 !py-2.5"
            >
              {t.login} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      <main>
      <section className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 md:grid-cols-2 md:py-24">

  {/* Left: Text */}
  <div className="hero-copy relative z-10">
    <h1 className="max-w-3xl text-4xl font-black leading-tight tracking-tight text-ink md:text-6xl">
      {t.title}
      <span className="block text-brand">{t.trusted}</span>
    </h1>

    <p className="mt-6 max-w-xl text-base leading-8 text-muted md:text-lg">
      {t.description}
    </p>

    <div className="mt-8 flex flex-wrap items-center gap-4">
      <Link to="/register" className="btn-primary">
        {t.start}
      </Link>

      <Link to="/about" className="btn-ghost">
        {t.discover}
      </Link>
    </div>

    
  </div>

  {/* Right: Image */}
  <div className="hero-visual flex items-center justify-center">
    <img
      src="/sahulat-hero.webp"
      alt="Sahulat services"
      className="h-auto w-full max-w-xl object-contain"
    />
  </div>

</section>

        <section id="services" className="border-y border-line bg-card/50 px-5 py-14">
          <div className="mx-auto max-w-7xl">
            <p className="text-center text-xs font-bold uppercase tracking-[.25em] text-brand">{t.platform}</p>
            <h2 className="mt-3 text-center text-3xl font-black">{t.realLife}</h2>
            <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                [t.home, t.homeDesc],
                [t.health, t.healthDesc],
                [t.tutoring, t.tutorDesc],
                [t.community, t.communityDesc]
              ].map(([a, b]) => (
                <div key={a} className="card">
                  <h3 className="font-bold">{a}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted">{b}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="pillars" className="mx-auto max-w-7xl px-5 py-16">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[.25em] text-brand">{t.people}</p>
            <h2 className="mt-3 text-3xl font-black md:text-4xl">{t.fourPillars}</h2>
            <p className="mt-3 leading-7 text-muted">{t.pillarsDesc}</p>
          </div>
          <div className="mt-9 grid gap-4 md:grid-cols-2">
            {pillars.map(({ icon: Icon, title, tag, text }) => (
              <article key={title} className="pillar-card card group transition hover:-translate-y-1 hover:border-brand/60">
                <div className="flex items-center justify-between">
                  <span className="rounded-2xl bg-brand/15 p-3 text-brand"><Icon className="h-6 w-6" /></span>
                  <span className="text-xs font-semibold text-muted">{tag}</span>
                </div>
                <h3 className="mt-5 text-xl font-extrabold">{title}</h3>
                <p className="mt-2 leading-7 text-muted">{text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 pb-14">
          <div className="mb-6 flex flex-col items-start justify-between gap-5 md:flex-row md:items-center">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[.2em] text-brand">{t.feedback}</p>
              <h2 className="mt-2 text-2xl font-extrabold">{t.honest}</h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-muted">{t.feedbackText}</p>
            </div>
            <Link to="/reviews" className="btn-ghost shrink-0">
              {t.readReviews} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {reviewState.status === 'loading' ? <div className="card py-8 text-center text-sm text-muted">{t.reviewLoading}</div> :
            reviewState.status === 'error' ? <div className="card py-8 text-center"><p className="font-semibold">{t.reviewUnavailable}</p><p className="mt-1 text-sm text-muted">{t.reviewUnavailableHint}</p></div> :
              reviewState.reviews.length ? <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {reviewState.reviews.slice(0, 3).map((review) => {
                  const providerRating = Number(review.providerRating || review.rating);
                  return (
                    <article key={review.id} className="card flex flex-col">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-brand">{t.customerReview}</span>
                        <span className="flex items-center gap-1 text-amber-500" aria-label={`${review.rating} / 5`}>
                          {Array.from({ length: 5 }, (_, i) => <Star key={i} className={`h-3.5 w-3.5 ${i < review.rating ? 'fill-current' : ''}`} />)}
                        </span>
                      </div>
                      <p className="mt-4 flex-1 text-sm leading-6">{review.comment || t.reviewFallback}</p>
                      <div className="mt-4 border-t border-line pt-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{t.providerRating}</p>
                        <div className="mt-1 flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-bold">{review.providerTitle || review.category}</span>
                          <span className="shrink-0 text-xs font-semibold text-amber-500">★ {providerRating.toFixed(1)} <span className="text-muted">({review.providerRatingCount || 0} {t.ratings})</span></span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div> : <div className="card py-8 text-center text-sm text-muted">{t.reviewEmpty}</div>}
        </section>

        <section className="mx-5 mb-16 rounded-[2rem] bg-gradient-to-br from-brand to-violet-700 px-6 py-12 text-center text-white md:mx-auto md:max-w-7xl">
          <h2 className="text-3xl font-black">{t.difference}</h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-white/80">{t.joinText}</p>
          <Link to="/register" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-indigo-700">
            {t.create} <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      </main>

      <footer className="border-t border-line px-5 py-7">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 text-xs text-muted">
          <Logo to="/" />
          <span>© {new Date().getFullYear()} Sahulat. {t.footer}</span>
          <div className="flex gap-4">
            <Link to="/about" className="hover:text-brand">{t.about}</Link>
            <Link to="/reviews" className="hover:text-brand">{t.reviews}</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function About() {
  const { lang } = useApp();
  const t = content[lang] || content.en;

  return (
    <div dir={lang === 'ur' ? 'rtl' : 'ltr'} className="min-h-screen">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Logo to="/" />
          <div className="flex gap-2">
            <ThemeLang />
            <Link to="/" className="btn-ghost">{t.homeNav}</Link>
            <Link to="/reviews" className="btn-ghost">{t.reviews}</Link>
            <Link to="/login" className="btn-primary">{t.login}</Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-14">
        <span className="pill bg-brand/15 text-brand">{t.about} Sahulat</span>
        <h1 className="mt-5 text-4xl font-black md:text-5xl">{t.aboutTitle}</h1>
        <p className="mt-6 max-w-3xl text-lg leading-8 text-muted">{t.aboutText}</p>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            [t.purpose, t.purposeText],
            [t.approach, t.approachText],
            [t.promise, t.promiseText]
          ].map(([h, p]) => (
            <div className="card" key={h}>
              <h2 className="font-bold">{h}</h2>
              <p className="mt-2 text-sm leading-7 text-muted">{p}</p>
            </div>
          ))}
        </div>

        <h2 className="mt-12 text-2xl font-extrabold">{t.fourPillars}</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {[
            [t.trustTag, 'TrustShield', t.trustText],
            [t.matchTag, 'SmartMatch', t.matchText],
            [t.peopleTag, 'CommunityCare', t.peopleText],
            [t.voiceTag, 'Sahulat Saathi', t.voiceText]
          ].map(([tag, title, text]) => (
            <div className="card" key={title}>
              <p className="text-xs font-semibold text-brand">{tag}</p>
              <h3 className="mt-1 font-bold">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{text}</p>
            </div>
          ))}
        </div>

        <div className="mt-10">
          <Link to="/register" className="btn-primary">
            {t.join} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </main>
    </div>
  );
}