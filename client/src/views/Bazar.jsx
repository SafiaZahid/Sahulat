import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Pill, Plus, Search, ShoppingBasket, ShoppingCart, Sparkles, Store, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { pkr } from '../api';
import { PRODUCTS } from '../data/bazarProducts';

const CATEGORIES = [
  { id: 'all', key: 'bazarAll', icon: ShoppingBasket },
  { id: 'grocery', key: 'bazarGroceries', icon: Store },
  { id: 'pharmacy', key: 'bazarPharmacy', icon: Pill },
  { id: 'daily', key: 'bazarDaily', icon: Sparkles },
];

export default function Bazar() {
  const { t, lang, bazarCart, setBazarCart } = useApp();
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const cartCount = bazarCart.reduce((count, item) => count + item.qty, 0);
  const subtotal = bazarCart.reduce((sum, item) => {
    const product = PRODUCTS.find((entry) => entry.id === item.id);
    return sum + (product ? product.price * item.qty : 0);
  }, 0);

  const visibleProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return PRODUCTS.filter((product) => {
      const matchesCategory = category === 'all' || product.category === category;
      const matchesQuery = !normalizedQuery || `${product.name.en} ${product.name.ur} ${product.detail.en}`.toLocaleLowerCase().includes(normalizedQuery);
      return matchesCategory && matchesQuery;
    });
  }, [category, query]);

  const changeQuantity = (id, amount) => {
    setBazarCart((current) => {
      const existing = current.find((item) => item.id === id);
      if (!existing && amount > 0) return [...current, { id, qty: Math.min(amount, 50) }];
      return current
        .map((item) => item.id === id ? { ...item, qty: Math.min(item.qty + amount, 50) } : item)
        .filter((item) => item.qty > 0);
    });
  };

  return (
    <div>
      <section className="relative overflow-hidden rounded-3xl border border-brand/20 bg-gradient-to-br from-brand/20 via-card to-mint/10 p-5 sm:p-7">
        <div className="absolute -end-10 -top-12 h-44 w-44 rounded-full bg-brand/10 blur-2xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="pill mb-3 bg-brand/15 text-brand dark:text-violet-300"><Store className="h-3.5 w-3.5" />{t('bazarDemo')}</span>
            <h1 className="text-2xl font-extrabold sm:text-3xl">{t('bazarTitle')}</h1>
            <p className="mt-1 max-w-lg text-sm text-muted">{t('bazarTagline')}</p>
          </div>
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand text-white shadow-lg shadow-brand/30"><ShoppingBasket className="h-7 w-7" /></div>
        </div>
      </section>

      <div className="mt-5 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section>
          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-muted" />
            <input className="input !ps-10" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('bazarSearch')} />
          </div>
          <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
            {CATEGORIES.map(({ id, key, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setCategory(id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition ${category === id ? 'border-brand bg-brand text-white' : 'border-line bg-card text-muted hover:border-brand'}`}
              >
                <Icon className="h-3.5 w-3.5" />{t(key)}
              </button>
            ))}
          </div>
          {category === 'pharmacy' && <p className="mt-3 rounded-xl border border-gold/30 bg-gold/10 p-3 text-xs leading-relaxed text-muted">{t('bazarRxNotice')}</p>}

          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {visibleProducts.length ? visibleProducts.map((product) => {
              const quantity = bazarCart.find((item) => item.id === product.id)?.qty || 0;
              return (
                <article key={product.id} className="card flex min-h-48 flex-col transition hover:border-brand/50">
                  <div className="flex items-start justify-between gap-3">
                    <img src={product.image} alt={product.name[lang] || product.name.en} loading="lazy" decoding="async" className="h-36 w-full rounded-2xl bg-card2 object-cover" />
                    <span className="pill bg-card2 text-muted">{t(product.category === 'grocery' ? 'bazarGroceries' : product.category === 'pharmacy' ? 'bazarPharmacy' : 'bazarDaily')}</span>
                  </div>
                  <h2 className="mt-3 text-sm font-bold">{product.name[lang] || product.name.en}</h2>
                  <p className="mt-1 text-xs text-muted">{product.detail[lang] || product.detail.en}</p>
                  <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                    <span className="font-extrabold">{pkr(product.price)}</span>
                    {quantity ? (
                      <div className="flex items-center gap-2 rounded-xl bg-card2 p-1">
                        <button className="rounded-lg p-1.5 hover:bg-card" aria-label={`${t('remove')} ${product.name[lang] || product.name.en}`} onClick={() => changeQuantity(product.id, -1)}><Minus className="h-3.5 w-3.5" /></button>
                        <span className="min-w-5 text-center text-sm font-bold">{quantity}</span>
                        <button className="rounded-lg p-1.5 hover:bg-card" aria-label={`${t('add')} ${product.name[lang] || product.name.en}`} onClick={() => changeQuantity(product.id, 1)}><Plus className="h-3.5 w-3.5" /></button>
                      </div>
                    ) : (
                      <button className="btn-ghost !px-3 !py-2 text-xs" onClick={() => changeQuantity(product.id, 1)}><Plus className="h-3.5 w-3.5" />{t('bazarAdd')}</button>
                    )}
                  </div>
                </article>
              );
            }) : <div className="card py-8 text-center text-sm text-muted sm:col-span-2 xl:col-span-3">{t('empty')}</div>}
          </div>
        </section>

        <aside className="card lg:sticky lg:top-24">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-bold"><ShoppingCart className="h-4 w-4 text-brand" />{t('bazarCart')}</h2>
            <span className="pill bg-brand/15 text-brand">{cartCount} {t('bazarItems')}</span>
          </div>
          {!bazarCart.length ? (
            <p className="mt-4 text-sm leading-relaxed text-muted">{t('bazarEmpty')}</p>
          ) : (
            <div className="mt-4 space-y-3">
              {bazarCart.map((item) => {
                const product = PRODUCTS.find((entry) => entry.id === item.id);
                if (!product) return null;
                return (
                  <div key={item.id} className="flex items-center gap-2 border-b border-line pb-3 last:border-0">
                    <img src={product.image} alt="" loading="lazy" decoding="async" className="h-10 w-10 rounded-lg object-cover" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-semibold">{product.name[lang] || product.name.en}</div>
                      <div className="text-[11px] text-muted">{item.qty} × {pkr(product.price)}</div>
                    </div>
                    <button className="rounded-lg p-2 text-muted hover:bg-rose-500/10 hover:text-rose-500" aria-label={`${t('remove')} ${product.name[lang] || product.name.en}`} onClick={() => changeQuantity(item.id, -item.qty)}><Trash2 className="h-4 w-4" /></button>
                  </div>
                );
              })}
              <div className="flex items-center justify-between pt-1 text-sm font-bold"><span>{t('amount')}</span><span>{pkr(subtotal)}</span></div>
              <Link to="/app/bazar/checkout" className="btn-primary w-full">{t('bazarCheckout')}</Link>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
