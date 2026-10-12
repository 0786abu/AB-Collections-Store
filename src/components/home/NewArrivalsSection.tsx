import { LuArrowRight } from 'react-icons/lu';
import { products } from '@/data/products';
import ProductCard from '../shared/ProductCard';
import SectionHeading from '../ui/SectionHeading';
import Button from '../ui/Button';
export default function NewArrivalsSection() {
  const picks = ['p002', 'p009', 'p003', 'p005'].map((id) => products.find((p) => p.id === id)!);
  return (
    <section className="container section pt-2!">
      <SectionHeading
        eyebrow="New arrivals"
        title="Fresh finds. Just landed."
        href="/shop?collection=new"
        label="Explore new arrivals"
      />
      <div className="product-grid">
        {picks.map((p) => (
          <ProductCard key={p.id} product={p} badge="New" design='new-arrival'   />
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
