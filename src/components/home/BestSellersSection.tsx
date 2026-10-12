'use client';
import { useState } from 'react';
import { products } from '@/data/products';
import ProductCard from '../shared/ProductCard';
import SectionHeading from '../ui/SectionHeading';
export default function BestSellersSection() {
  const [tab, setTab] = useState('All');
  const list =
    tab === 'All'
      ? ['p001', 'p006', 'p007', 'p008'].map((id) => products.find((p) => p.id === id)!)
      : products
          .filter((p) =>
            tab === 'Charging'
              ? ['Chargers', 'Cables'].includes(p.category)
              : tab === 'Protection'
                ? ['Cases', 'Screen protection'].includes(p.category)
                : p.category === 'Audio',
          )
          .slice(0, 4);
  return (
    <section className="container section">
      <SectionHeading eyebrow="Most selling" title="The everyday favourites.">
        <div className="hidden sm:flex gap-2">
          {['All', 'Charging', 'Protection', 'Audio'].map((t) => (
            <button
              key={t}
              className={`pill px-4! ${t === tab ? 'selected' : ''}`}
              onClick={() => setTab(t)}
            >
              {t}
            </button>
          ))}
        </div>
      </SectionHeading>
      <div className="sm:hidden flex gap-2 mb-4 overflow-auto">
        {['All', 'Charging', 'Protection', 'Audio'].map((t) => (
          <button
            key={t}
            className={`pill ${t === tab ? 'selected' : ''}`}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="product-grid">
        {list.map((p) => (
          <ProductCard key={p.id} product={p} badge="Bestseller" design='premium' />
        ))}
      </div>
    </section>
  );
}
