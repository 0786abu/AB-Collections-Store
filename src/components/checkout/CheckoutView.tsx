'use client';
import { useState, useEffect } from 'react';
import { useAppSelector } from '@/redux/hooks';
import CheckoutForm from './CheckoutForm';
import CheckoutProgress from './CheckoutProgress';
import Breadcrumbs from '../ui/Breadcrumbs';
import EmptyState from '../ui/EmptyState';
import Button from '../ui/Button';
export default function CheckoutView() {
  const [activeOrder, setActiveOrder] = useState('');
  const lines = useAppSelector((s) => s.cart.lines);
  const pendingOrder = useAppSelector((s) => s.cart.checkoutOrder);
  const loading = useAppSelector((s) => s.cart.pending.read);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  if (!ready || (loading && !lines.length && !activeOrder))
    return <div className="site-container py-20 text-center muted">Preparing your checkout…</div>;
  return (
    <div className="site-container">
      <Breadcrumbs items={[{ label: 'Your bag', href: '/cart' }, { label: 'Checkout' }]} />
      <CheckoutProgress />
      <div className="page-heading">
        <span className="eyebrow">One step closer</span>
        <h1>A considered checkout.</h1>
        <p>Your essentials, all together.</p>
      </div>
      {pendingOrder && (
        <div className="soft-panel p-4 mb-4">
          <p>A payment is pending for this cart.</p>
          <Button href={'/account/orders/' + pendingOrder}>Resume or cancel pending payment</Button>
        </div>
      )}
      {lines.length || activeOrder ? (
        <CheckoutForm onOrderCreated={setActiveOrder} />
      ) : (
        <EmptyState
          title="Choose your essentials first."
          message="Your bag is empty. Find an everyday upgrade and come back to checkout."
        />
      )}
    </div>
  );
}
