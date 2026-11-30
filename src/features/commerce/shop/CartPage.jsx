import { PageHeader } from '../../../components/UI/AppUI';
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Minus, Package, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { formatCurrency } from "../services/productService";
import { subscribeActiveCart, updateCartItemQuantity } from "../services/cartService";

const CartPage = () => {
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const items = cart?.status === "active" ? cart.items || [] : [];

  useEffect(() => { setLoading(true); setError(''); return subscribeActiveCart(value => { setCart(value); setLoading(false); }, () => { setLoading(false); setError('Your cart could not be loaded. Please try again.'); }); }, [attempt]);
  const changeQuantity = async (item, quantity) => {
    if (busy) return;
    if (!navigator.onLine) { setError('Reconnect to update your cart.'); return; }
    setBusy(true); setError('');
    try { await updateCartItemQuantity(item.productId, quantity); }
    catch { setError('Could not update your cart. Please try again.'); }
    finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen bg-[var(--app-bg)] px-4 py-5 pb-28 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <PageHeader eyebrow="Pawppy cart" icon={ShoppingBag} title="Cart" description="Review items before placing a pay-on-delivery order." />

        {error && <div role="alert" className="app-notice app-notice-error">{error}<button className="app-text-button" onClick={() => setAttempt(value => value + 1)}>Try again</button></div>}
        {busy && <p role="status" className="app-notice">Saving cart changes…</p>}
        {loading ? <div role="status" className="app-loading">Loading your cart…</div> : items.length === 0 ? (
          <section className="rounded-3xl border border-violet-100 bg-white p-10 text-center shadow-sm">
            <Package className="mx-auto h-12 w-12 text-violet-300" />
            <h2 className="mt-3 text-xl font-black text-slate-950">Your cart is empty</h2>
            <Link to="/shop" className="mt-5 inline-flex rounded-full bg-[var(--app-accent-hover)] px-5 py-3 text-sm font-black text-white">Browse shop</Link>
          </section>
        ) : (
          <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
            <section className="overflow-hidden rounded-3xl border border-violet-100 bg-white shadow-sm">
              <div className="divide-y divide-slate-100">
                {items.map((item) => (
                  <div key={item.productId} className="grid gap-3 p-4 sm:grid-cols-[72px_1fr_auto] sm:items-center">
                    <div className="h-[72px] w-[72px] overflow-hidden rounded-2xl bg-violet-50">
                      {item.image ? <img src={item.image} alt={item.title} className="h-full w-full object-cover" /> : null}
                    </div>
                    <div>
                      <h2 className="font-black text-slate-950">{item.title}</h2>
                      <p className="mt-1 text-sm text-slate-500">SKU {item.sku}</p>
                      <p className="mt-1 font-black text-[var(--app-accent-hover)]">{formatCurrency(item.unitPrice)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button disabled={busy} aria-label={`Decrease quantity for ${item.title}`} onClick={() => changeQuantity(item, item.quantity - 1)} className="app-icon-button rounded-full bg-slate-100 p-2"><Minus className="h-4 w-4" /></button>
                      <span className="w-8 text-center font-black">{item.quantity}</span>
                      <button disabled={busy} aria-label={`Increase quantity for ${item.title}`} onClick={() => changeQuantity(item, item.quantity + 1)} className="app-icon-button rounded-full bg-slate-100 p-2"><Plus className="h-4 w-4" /></button>
                      <button disabled={busy} aria-label={`Remove ${item.title} from cart`} onClick={() => changeQuantity(item, 0)} className="app-icon-button rounded-full bg-rose-50 p-2 text-rose-600"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <aside className="h-fit rounded-3xl border border-violet-100 bg-white p-4 shadow-sm">
              <h2 className="text-lg font-black text-slate-950">Summary</h2>
              <div className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between"><span className="text-slate-500">Subtotal</span><span className="font-black">{formatCurrency(cart?.subtotal || 0)}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Shipping</span><span className="font-black">Calculated at checkout</span></div>
              </div>
              <Link to="/checkout" className="mt-5 flex w-full justify-center rounded-xl bg-[var(--app-accent-hover)] px-4 py-3 text-sm font-black text-white">
                Continue to checkout
              </Link>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
};

export default CartPage;
