import { products } from '@/data/products';
import type { Product } from '@/types';
import ProductCard from '../shared/ProductCard';
import SectionHeading from '../ui/SectionHeading';
export default function RelatedProducts({ product: p }: { product: Product }) {
  const picks =
    p.id === 'p001'
      ? ['p005', 'p002', 'p003', 'p004'].map((id) => products.find((p) => p.id === id)!)
      : [
          ...products.filter((x) => x.id !== p.id && x.category === p.category),
          ...products.filter((x) => x.id !== p.id && x.category !== p.category),
        ].slice(0, 4);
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
