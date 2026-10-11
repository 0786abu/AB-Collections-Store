import Image from 'next/image';
import Link from 'next/link';
import { LuArrowRight } from 'react-icons/lu';
import { categories } from '@/data/categories';
import SectionHeading from '../ui/SectionHeading';
export default function CategoriesSection() {
  return (
    <section className="container section">
      <SectionHeading
        eyebrow="Find your everyday essential"
        title="A little upgrade. A big difference."
        href="/shop"
        label="View all categories"
      />
      <div className="category-grid">
        {categories.map((c) => (
          <Link
            key={c.name}
            href={`/shop?category=${encodeURIComponent(c.name)}`}
            className="category-card"
          >
            <div className="relative">
              <Image
                src={c.image}
                alt={c.name}
                width={250}
                height={250}
                sizes="(max-width:767px) 30vw, 210px"
                quality={90}
              />
            </div>
            <div className="flex justify-between items-center gap-1 px-2 py-2">
              <span className="font-bold text-xs">{c.name}</span>
              <LuArrowRight size={14} className="gold-text" />
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
