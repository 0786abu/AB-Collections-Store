import { LuArrowRight } from 'react-icons/lu';
import type { Product } from '@/types';
import ProductCard from '../shared/ProductCard';
import SectionHeading from '../ui/SectionHeading';
import Button from '../ui/Button';
export default async function NewArrivalsSection() {
  let picks: Product[];
  try {
    if (!process.env.APP_ORIGIN) throw new Error('APP_ORIGIN is required');
    const response = await fetch(new URL('/api/products/collections/new', process.env.APP_ORIGIN), {
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error('Collection request failed');
    const data: { products: Product[] } = await response.json();
    if (!Array.isArray(data.products)) throw new Error('Invalid collection response');
    picks = data.products;
  } catch {
    return (
      <section className="site-container section">
        <SectionHeading
          title="Fresh finds. Just landed."
          href="/shop?collection=new"
          label="View collection"
        />
        <p role="status" className="muted">
          Products are temporarily unavailable. Please try again shortly.
        </p>
      </section>
    );
  }
  if (!picks.length) return null;

  return (
    <section className="site-container section pt-2!" data-home-collection="new">
      <SectionHeading
        eyebrow="New arrivals"
        title="Fresh finds. Just landed."
        href="/shop?collection=new"
        label="Explore new arrivals"
      />
      <div className="product-grid">
        {picks.map((p) => (
          <ProductCard key={p.id} product={p} badge="New" design="new-arrival" />
        ))}
      </div>
      <div className="text-center mt-6">
        <Button href="/shop" size="small">
          Explore all accessories <LuArrowRight size={15} />
        </Button>
      </div>
    </section>
  );
}
