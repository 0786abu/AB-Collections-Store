'use client';
import { useEffect, useRef, useState } from 'react';
import { loadStripe } from '@stripe/stripe-js/pure';
import type { StripeEmbeddedCheckout } from '@stripe/stripe-js';
import Button from '../ui/Button';
export default function StripePayment({
  clientSecret,
  orderId,
}: {
  clientSecret: string;
  orderId: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let cancelled = false;
    let checkout: StripeEmbeddedCheckout | undefined;
    setLoading(true);
    setError('');
    async function mountPayment() {
      try {
        const key = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
        if (!key?.startsWith('pk_test_'))
          throw new Error('Configure the Stripe test publishable key, then restart Next.js.');
        const stripe = await loadStripe(key);
        if (cancelled) return;
        if (!stripe) throw new Error('Stripe could not load. Check your connection and retry.');
        const instance = await stripe.createEmbeddedCheckoutPage({
          clientSecret,
          onComplete() {
            if (!cancelled)
              window.location.assign('/checkout/success?order=' + encodeURIComponent(orderId));
          },
        });
        checkout = instance;
        if (cancelled) {
          instance.destroy();
          return;
        }
        if (container.current) instance.mount(container.current);
        setLoading(false);
      } catch (failure) {
        if (cancelled) return;
        setLoading(false);
        setError(
          failure instanceof Error && failure.message.startsWith('Configure')
            ? failure.message
            : 'The secure card form could not load. Check your connection or browser blocker, then retry. Your existing order will be reused.',
        );
      }
    }
    void mountPayment();
    return () => {
      cancelled = true;
      checkout?.destroy();
    };
  }, [clientSecret, orderId, attempt]);
  return (
    <div className="min-w-0 mt-4">
      {loading && (
        <p role="status" className="text-sm py-5">
          Loading secure card form…
        </p>
      )}
      {error && (
        <div role="alert" className="text-sm py-4">
          <p>{error}</p>
          <Button onClick={() => setAttempt((value) => value + 1)}>Retry card form</Button>
        </div>
      )}
      <div ref={container} aria-label="Secure Stripe payment" aria-busy={loading} />
    </div>
  );
}
