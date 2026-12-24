import Image from 'next/image';
import Link from 'next/link';
import { LuArrowRight } from 'react-icons/lu';

import SectionHeading from '../ui/SectionHeading';
export default async function CategoriesSection() {
  let categories: { name: string; slug: string; image: string }[];
  try {
    if (!process.env.APP_ORIGIN) throw new Error('APP_ORIGIN is required');
    const response = await fetch(new URL('/api/catalog', process.env.APP_ORIGIN), {
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error('Categories unavailable');
    const data = await response.json();
    if (!Array.isArray(data.categories)) throw new Error('Invalid categories');
    categories = data.categories;
  } catch {
    return (
      <section className="site-container section">
        <p role="status">Categories are temporarily unavailable. Please try again shortly.</p>
      </section>
    );
  }
  if (!categories.length) return null;
  return (
    <section className="site-container section">
      <SectionHeading
        eyebrow="Find your everyday essential"
        title="A little upgrade. A big difference."
        href="/shop"
        label="View all categories"
      />
      <div className="category-grid">
        {categories.map((c) => (
          <Link key={c.name} href={`/shop/${c.slug}`} className="category-card">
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
              <span className="font-bold text-xs [@media(max-width:767px)]:text-[9px]">
                {c.name}
              </span>
              <LuArrowRight size={14} className="gold-text" />
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
