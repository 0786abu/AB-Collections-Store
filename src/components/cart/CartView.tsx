'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { LuArrowLeft, LuArrowRight } from 'react-icons/lu';
import { useAppSelector } from '@/redux/hooks';

import { calculateCart } from '@/lib/pricing';
import { money } from '@/lib/money';
import BundleCartItem from './BundleCartItem';
import SingleCartItem from './SingleCartItem';
import OrderSummary from './OrderSummary';
import Breadcrumbs from '../ui/Breadcrumbs';
import EmptyState from '../ui/EmptyState';
import SectionHeading from '../ui/SectionHeading';
import ProductCard from '../shared/ProductCard';
import Button from '../ui/Button';
export default function CartView() {
  const { lines, coupon, products, summary, lineProducts } = useAppSelector((s) => s.cart);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const bundles = lines.filter((l) => l.kind === 'bundle');
  const singles = lines.filter((l) => l.kind === 'product');
  const count = lines.reduce(
    (s, l) => s + l.quantity * (l.kind === 'bundle' ? l.productIds.length : 1),
    0,
  );
  const totals = summary || calculateCart([], []);
  if (!hydrated)
    return <div className="site-container py-20 text-center muted">Loading your bag…</div>;
  return (
    <div className={`site-container ${lines.length ? 'has-mobile-bar' : ''}`}>
      <Breadcrumbs items={[{ label: 'Your bag' }]} />
      <div className="page-heading flex items-end justify-between gap-4">
        <div>
          <h1>Your bag.</h1>
          <p>
            {count} products · {bundles.length} {bundles.length === 1 ? 'bundle' : 'bundles'} +{' '}
            {singles.length} {singles.length === 1 ? 'single item' : 'single items'}
          </p>
        </div>
        <Link href="/shop" className="text-link text-ink!">
          <LuArrowLeft size={16} />
          Continue shopping
        </Link>
      </div>
      {!lines.length ? (
        <EmptyState
          title="Your bag is waiting for a little upgrade."
          message="Explore everyday essentials or build a bundle and make your setup yours."
        />
      ) : (
        <>
          <div className="grid lg:grid-cols-[2.05fr_1fr] gap-6 items-start">
            <div className="space-y-4">
              {lines.map((l) =>
                l.kind === 'bundle' ? (
                  <BundleCartItem key={l.id} line={l} products={lineProducts[l.id] || products} />
                ) : (
                  <SingleCartItem key={l.id} line={l} products={products} />
                ),
              )}
            </div>
            <OrderSummary />
          </div>
          <div className="mobile-checkout">
            <div>
              <span className="muted block text-[9px]">Estimated total</span>
              <strong className="gold-text font-extrabold text-xl">{money(totals.total)}</strong>
            </div>
            <Button href="/checkout" variant="gold" size="small">
              Checkout <LuArrowRight size={16} />
            </Button>
          </div>
        </>
      )}
      <section className="mt-9">
        <SectionHeading
          title="A little more for your setup"
          href="/shop"
          label="View all accessories"
        />
        <div className="grid md:grid-cols-3 gap-4">
          {products.slice(0, 3).map((product) => (
            <ProductCard key={product.id} product={product} horizontal />
          ))}{' '}
        </div>
      </section>
    </div>
  );
}
