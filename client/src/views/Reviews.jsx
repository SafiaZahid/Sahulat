import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Star, Quote, ShieldCheck, Sparkles } from 'lucide-react';
import api from '../api';
import { Logo, ThemeLang } from '../components/Layouts';

export default function Reviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    api.get('/reviews/public')
      .then(({ data }) => { if (active) setReviews(data.reviews || []); })
      .catch(() => { if (active) setError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  return <div className="min-h-screen overflow-hidden">
    <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-4">
        <Logo to="/" />
        <nav className="hidden items-center gap-6 text-sm text-muted md:flex">
          <Link to="/" className="hover:text-brand">Home</Link><Link to="/about" className="hover:text-brand">About</Link><Link to="/#pillars" className="hover:text-brand">Our pillars</Link>
        </nav>
        <div className="flex items-center gap-2"><ThemeLang/><Link to="/login" className="btn-primary !px-4 !py-2.5">Login <ArrowRight className="h-4 w-4"/></Link></div>
      </div>
    </header>
    <main>
      <section className="relative isolate overflow-hidden px-5 py-20 text-center md:py-28">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(124,77,255,.22),transparent_58%)]"/>
        <span className="pill bg-brand/15 text-brand"><Star className="h-3.5 w-3.5 fill-current"/> Community voices</span>
        <h1 className="mx-auto mt-5 max-w-3xl text-4xl font-black tracking-tight md:text-6xl">Real experiences.<br/><span className="text-brand">Better everyday help.</span></h1>
        <p className="mx-auto mt-5 max-w-2xl text-base leading-8 text-muted">Feedback from completed Sahulat bookings helps our community make informed choices and helps providers keep improving.</p>
        <div className="mx-auto mt-9 flex max-w-xl flex-wrap justify-center gap-3"><Link to="/register" className="btn-primary">Join Sahulat <ArrowRight className="h-4 w-4"/></Link><Link to="/" className="btn-ghost">Explore services</Link></div>
      </section>
      <section className="mx-auto max-w-7xl px-5 pb-20">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.22em] text-brand">Customer reviews</p><h2 className="mt-2 text-2xl font-extrabold md:text-3xl">What people are saying</h2></div><span className="pill bg-mint/15 text-teal-600 dark:text-mint"><ShieldCheck className="h-3.5 w-3.5"/> From completed bookings</span></div>
        {loading ? <div className="card py-12 text-center text-muted">Loading customer feedback…</div> :
          error ? <div className="card py-12 text-center"><p className="font-bold">Reviews are temporarily unavailable.</p><p className="mt-2 text-sm text-muted">Please try again in a moment.</p></div> :
          reviews.length ? <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{reviews.map((r) => <article key={r.id} className="card flex min-h-56 flex-col border-white/10 bg-gradient-to-br from-card to-card2 p-6 shadow-xl shadow-brand/5"><Quote className="h-7 w-7 text-brand/70"/><p className="mt-4 flex-1 leading-7">{r.comment || 'The customer shared a rating for this completed service.'}</p><div className="mt-5 border-t border-line pt-4"><div className="flex items-center justify-between gap-2"><span className="text-sm font-bold">Verified customer</span><span className="flex items-center gap-1 text-amber-500">{Array.from({length:5},(_,i)=><Star key={i} className={`h-3.5 w-3.5 ${i<r.rating?'fill-current':''}`}/>)}</span></div><p className="mt-1 text-xs text-muted">{r.category || 'Sahulat service'}{r.providerCategory ? ` · ${r.providerCategory}` : ''}</p></div></article>)}</div> :
          <div className="card relative overflow-hidden py-14 text-center"><span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand/15 text-brand"><Sparkles className="h-7 w-7"/></span><h3 className="mt-4 text-xl font-extrabold">Your experience belongs here</h3><p className="mx-auto mt-2 max-w-md text-sm leading-7 text-muted">There are no published reviews yet. After a completed booking, customers can leave a rating and help the next person choose with confidence.</p><Link to="/register" className="btn-primary mt-6">Get started <ArrowRight className="h-4 w-4"/></Link></div>}
      </section>
      <section className="mx-5 mb-16 rounded-[2rem] bg-gradient-to-br from-brand via-violet-700 to-indigo-900 px-6 py-12 text-center text-white md:mx-auto md:max-w-7xl"><h2 className="text-3xl font-black">Good service deserves to be shared.</h2><p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-white/80">Book with confidence, share honest feedback and help build a more trusted local services community.</p><Link to="/register" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-indigo-700">Become part of Sahulat <ArrowRight className="h-4 w-4"/></Link></section>
    </main>
    <footer className="border-t border-line px-5 py-7"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 text-xs text-muted"><Logo to="/"/><span>© {new Date().getFullYear()} Sahulat · Everyday help, with care.</span><Link to="/about" className="hover:text-brand">About Sahulat</Link></div></footer>
  </div>;
}
