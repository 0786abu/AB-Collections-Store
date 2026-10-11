'use client';
import { useAppSelector } from '@/redux/hooks';
import CheckoutForm from './CheckoutForm';
import CheckoutProgress from './CheckoutProgress';
import Breadcrumbs from '../ui/Breadcrumbs';
import EmptyState from '../ui/EmptyState';
export default function CheckoutView() {
  const lines = useAppSelector((s) => s.cart.lines);
  const ready = useAppSelector((s) => s.ui.hydrated);
  if (!ready)
    return <div className="container py-20 text-center muted">Preparing your checkout…</div>;
  return (
    <div className="container">
      <Breadcrumbs items={[{ label: 'Your bag', href: '/cart' }, { label: 'Checkout' }]} />
      <CheckoutProgress />
      <div className="page-heading">
        <span className="eyebrow">One step closer</span>
        <h1>A considered checkout.</h1>
        <p>Your essentials, all together.</p>
      </div>
      {lines.length ? (
        <CheckoutForm />
      ) : (
        <EmptyState
          title="Choose your essentials first."
          message="Your bag is empty. Find an everyday upgrade and come back to checkout."
        />
      )}
    </div>
  );
}
