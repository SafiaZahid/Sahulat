import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, MapPin, Minus, Plus, Trash2, Wallet } from 'lucide-react';
import api, { errMsg, pkr } from '../api';
import { useApp } from '../context/AppContext';
import { PRODUCTS } from '../data/bazarProducts';

const newIdempotencyKey = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

export default function BazarCheckout() {
  const { t, lang, user, setUser, bazarCart, setBazarCart, toast } = useApp();
  const [delivery, setDelivery] = useState({
    name: user.name || '',
    phone: user.phone || '',
    city: user.city || '',
    area: user.area || '',
    address: '',
    notes: '',
  });
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [order, setOrder] = useState(null);
  const idempotencyKey = useRef(null);

  const cartItems = bazarCart
    .map((item) => ({ cartItem: item, product: PRODUCTS.find((entry) => entry.id === item.id) }))
    .filter((item) => item.product);
  const total = cartItems.reduce((sum, { cartItem, product }) => sum + product.price * cartItem.qty, 0);
  const walletBalance = Number(user.walletBalance || 0);

  const updateDelivery = (field, value) => {
    setDelivery((current) => ({ ...current, [field]: value }));
    idempotencyKey.current = null;
    setErrorMessage('');
  };

  const changeQuantity = (id, amount) => {
    setBazarCart((current) => current
      .map((item) => item.id === id ? { ...item, qty: Math.min(50, item.qty + amount) } : item)
      .filter((item) => item.qty > 0));
    idempotencyKey.current = null;
    setErrorMessage('');
  };

  const removeItem = (id) => {
    setBazarCart((current) => current.filter((item) => item.id !== id));
    idempotencyKey.current = null;
    setErrorMessage('');
  };

  const changePaymentMethod = (method) => {
    setPaymentMethod(method);
    idempotencyKey.current = null;
    setErrorMessage('');
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!cartItems.length || busy) return;
    setBusy(true);
    setErrorMessage('');
    idempotencyKey.current ||= newIdempotencyKey();

    try {
      const { data } = await api.post(
        '/bazar/orders',
        {
          items: cartItems.map(({ cartItem }) => ({ productId: cartItem.id, quantity: cartItem.qty })),
          paymentMethod,
          delivery,
        },
        { headers: { 'Idempotency-Key': idempotencyKey.current } }
      );
      setOrder(data.order);
      setBazarCart([]);
      if (typeof data.balance === 'number') {
        setUser((current) => current ? { ...current, walletBalance: data.balance } : current);
      }
      toast(t('checkoutSaved'));
    } catch (error) {
      setErrorMessage(error.response?.status === 402 ? t('checkoutInsufficient') : errMsg(error));
    } finally {
      setBusy(false);
    }
  };

  if (order) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <section className="card border-emerald-500/30 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
          <h1 className="mt-3 text-2xl font-extrabold">{t('checkoutComplete')}</h1>
          <p className="mt-2 text-sm leading-6 text-muted">{t('checkoutConfirmation').replace('{orderNo}', order.orderNo)}</p>
        </section>
        <section className="card space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-bold">{t('checkoutOrderNumber')}</h2>
            <b dir="ltr">{order.orderNo}</b>
          </div>
          <div className="divide-y divide-line border-y border-line">
            {order.items.map((item) => {
              const product = PRODUCTS.find((entry) => entry.id === item.productId);
              const name = product?.name[lang] || item.name;
              return (
                <div key={item.productId} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <span>{name} × {item.quantity}</span>
                  <b dir="ltr">{pkr(item.lineTotal)}</b>
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-between font-extrabold">
            <span>{t('amount')}</span><span dir="ltr">{pkr(order.total)}</span>
          </div>
          <p className="text-sm text-muted">
            {t('checkoutPayment')}: {order.paymentMethod === 'wallet' ? t('checkoutWallet') : t('checkoutCod')}
            {' · '}
            {order.paymentStatus === 'paid' ? t('checkoutWalletPaid') : t('checkoutCodDue')}
          </p>
          <Link to="/app/bazar" className="btn-primary w-full">{t('checkoutReturn')}</Link>
        </section>
      </div>
    );
  }

  if (!cartItems.length) {
    return (
      <section className="card mx-auto max-w-2xl text-center">
        <h1 className="text-2xl font-extrabold">{t('checkoutTitle')}</h1>
        <p className="mt-2 text-sm text-muted">{t('checkoutEmpty')}</p>
        <Link to="/app/bazar" className="btn-primary mt-5">{t('checkoutReturn')}</Link>
      </section>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="flex items-center gap-3">
        <Link to="/app/bazar" className="btn-ghost !px-2.5 !py-2" aria-label={t('back')}><ArrowLeft className="h-4 w-4" /></Link>
        <div>
          <h1 className="text-2xl font-extrabold">{t('checkoutTitle')}</h1>
          <p className="mt-1 text-sm text-muted">{t('checkoutDescription')}</p>
        </div>
      </div>

      <div role="note" className="rounded-xl border border-gold/40 bg-gold/10 p-3 text-sm leading-6 text-muted">
        {t('checkoutNotice')}
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <form onSubmit={submit} className="space-y-4">
          <section className="card space-y-3">
            <h2 className="flex items-center gap-2 font-bold"><MapPin className="h-4 w-4 text-brand" />{t('checkoutDelivery')}</h2>
            <div>
              <label className="label" htmlFor="checkout-name">{t('name')}</label>
              <input id="checkout-name" className="input" value={delivery.name} onChange={(event) => updateDelivery('name', event.target.value)} required maxLength={80} autoComplete="name" />
            </div>
            <div>
              <label className="label" htmlFor="checkout-phone">{t('phone')}</label>
              <input id="checkout-phone" className="input" type="tel" value={delivery.phone} onChange={(event) => updateDelivery('phone', event.target.value)} required maxLength={30} autoComplete="tel" dir="ltr" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="checkout-city">{t('city')}</label>
                <input id="checkout-city" className="input" value={delivery.city} onChange={(event) => updateDelivery('city', event.target.value)} required maxLength={100} autoComplete="address-level2" />
              </div>
              <div>
                <label className="label" htmlFor="checkout-area">{t('area')}</label>
                <input id="checkout-area" className="input" value={delivery.area} onChange={(event) => updateDelivery('area', event.target.value)} required maxLength={100} autoComplete="address-level3" />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="checkout-address">{t('address')}</label>
              <textarea id="checkout-address" className="input" rows={3} value={delivery.address} onChange={(event) => updateDelivery('address', event.target.value)} required maxLength={300} autoComplete="street-address" />
            </div>
            <div>
              <label className="label" htmlFor="checkout-notes">{t('notes')}</label>
              <textarea id="checkout-notes" className="input" rows={2} value={delivery.notes} onChange={(event) => updateDelivery('notes', event.target.value)} maxLength={500} />
            </div>
          </section>

          <fieldset className="card space-y-3">
            <legend className="font-bold">{t('checkoutPayment')}</legend>
            <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${paymentMethod === 'cod' ? 'border-brand bg-brand/5' : 'border-line'}`}>
              <input type="radio" name="payment-method" value="cod" checked={paymentMethod === 'cod'} onChange={() => changePaymentMethod('cod')} className="mt-1 accent-brand" />
              <span><span className="block text-sm font-bold">{t('checkoutCod')}</span><span className="mt-1 block text-xs text-muted">{t('checkoutCodDescription')}</span></span>
            </label>
            <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${paymentMethod === 'wallet' ? 'border-brand bg-brand/5' : 'border-line'}`}>
              <input type="radio" name="payment-method" value="wallet" checked={paymentMethod === 'wallet'} onChange={() => changePaymentMethod('wallet')} className="mt-1 accent-brand" />
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2 text-sm font-bold"><span className="flex items-center gap-2"><Wallet className="h-4 w-4 text-brand" />{t('checkoutWallet')}</span><span dir="ltr">{pkr(walletBalance)}</span></span>
                <span className="mt-1 block text-xs text-muted">{t('checkoutWalletDescription')}</span>
              </span>
            </label>
            {paymentMethod === 'wallet' && walletBalance < total && (
              <p className="text-sm text-rose-500">{t('checkoutBalanceLow')} <Link to="/app/wallet" className="font-bold underline">{t('checkoutTopUp')}</Link></p>
            )}
          </fieldset>

          {errorMessage && <p role="alert" className="rounded-xl bg-rose-500/10 p-3 text-sm text-rose-500">{errorMessage}</p>}
          <button className="btn-primary w-full" disabled={busy}>
            {busy ? t('checkoutSubmitting') : t('checkoutPlaceOrder')}
          </button>
        </form>

        <aside className="card lg:sticky lg:top-24">
          <h2 className="font-bold">{t('bazarCart')}</h2>
          <div className="mt-3 divide-y divide-line border-y border-line">
            {cartItems.map(({ cartItem, product }) => (
              <div key={product.id} className="flex items-center gap-3 py-3">
                <img src={product.image} alt="" className="h-12 w-12 rounded-lg object-cover" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{product.name[lang] || product.name.en}</div>
                  <div className="mt-1 flex items-center gap-1">
                    <button
                      type="button"
                      className="rounded-lg p-1.5 hover:bg-card2 disabled:opacity-50"
                      aria-label={`${t('bazarDecrease')} ${product.name[lang] || product.name.en}`}
                      onClick={() => changeQuantity(product.id, -1)}
                      disabled={busy}
                    ><Minus className="h-3.5 w-3.5" /></button>
                    <span className="min-w-5 text-center text-xs font-semibold" aria-live="polite">{cartItem.qty}</span>
                    <button
                      type="button"
                      className="rounded-lg p-1.5 hover:bg-card2 disabled:opacity-50"
                      aria-label={`${t('bazarIncrease')} ${product.name[lang] || product.name.en}`}
                      onClick={() => changeQuantity(product.id, 1)}
                      disabled={busy || cartItem.qty >= 50}
                    ><Plus className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
                <b className="text-sm" dir="ltr">{pkr(product.price * cartItem.qty)}</b>
                <button
                  type="button"
                  className="rounded-lg p-2 text-muted hover:bg-rose-500/10 hover:text-rose-500 disabled:opacity-50"
                  aria-label={`${t('bazarRemoveItem')} ${product.name[lang] || product.name.en}`}
                  onClick={() => removeItem(product.id)}
                  disabled={busy}
                ><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between pt-4 font-extrabold"><span>{t('amount')}</span><span dir="ltr">{pkr(total)}</span></div>
          <Link to="/app/bazar" className="mt-3 inline-block text-sm font-semibold text-brand underline">{t('checkoutEditBasket')}</Link>
        </aside>
      </div>
    </div>
  );
}
