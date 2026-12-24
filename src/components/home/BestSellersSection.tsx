import Link from 'next/link';
import type { Product } from '@/types';
import ProductCard from '../shared/ProductCard';
import SectionHeading from '../ui/SectionHeading';

export default async function BestSellersSection({ category = 'all' }: { category?: string }) {
  const tab = ['all', 'charging', 'protection', 'audio'].includes(category) ? category : 'all';
  let products: Product[];
  try {
    if (!process.env.APP_ORIGIN) throw new Error('APP_ORIGIN is required');
    const url = new URL('/api/products/collections/best', process.env.APP_ORIGIN);
    url.searchParams.set('category', tab);
    const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error('Collection request failed');
    const data: { products: Product[] } = await response.json();
    if (!Array.isArray(data.products)) throw new Error('Invalid collection response');
    products = data.products;
  } catch {
    return (
      <section className="site-container section">
        <SectionHeading
          title="The everyday favourites."
          href="/shop?collection=best"
          label="Explore best sellers"
        />
        <p role="status" className="muted">
          Products are temporarily unavailable. Please try again shortly.
        </p>
      </section>
    );
  }
  if (!products.length && tab === 'all') return null;
  return (
    <section id="best-sellers" className="site-container section" data-home-collection="best">
      <SectionHeading
        eyebrow="Most selling"
        title="The everyday favourites."
        href="/shop?collection=best"
        label="Explore best sellers"
      />
      <nav className="mb-5 flex gap-2 overflow-auto" aria-label="Best-seller categories">
        {['all', 'charging', 'protection', 'audio'].map((value) => (
          <Link
            key={value}
            href={value === 'all' ? '/#best-sellers' : '/?bestCategory=' + value + '#best-sellers'}
            prefetch={false}
            scroll={false}
            aria-current={tab === value ? 'page' : undefined}
            className={'pill px-4 ' + (tab === value ? 'selected' : '')}
          >
            {value.charAt(0).toUpperCase() + value.slice(1)}
          </Link>
        ))}
      </nav>
      {products.length ? (
        <div className="product-grid">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} badge="Bestseller" design="premium" />
          ))}
        </div>
      ) : (
        <p className="muted">No best sellers in this category yet.</p>
      )}
    </section>
  );
}
