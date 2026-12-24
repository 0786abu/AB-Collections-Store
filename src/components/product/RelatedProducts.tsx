import type { Product } from '@/types';
import ProductCard from '../shared/ProductCard';
import SectionHeading from '../ui/SectionHeading';
export default function RelatedProducts({ products: picks }: { products: Product[] }) {
  if (!picks.length) return null;
  return (
    <section className="mt-8">
      <SectionHeading title="You might also like" href="/shop" label="View all products" />
      <div className="product-grid">
        {picks.map((x) => (
          <ProductCard key={x.id} product={x} />
        ))}
      </div>
    </section>
  );
}
