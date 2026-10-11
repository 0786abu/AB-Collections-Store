import Image from 'next/image';
import Link from 'next/link';
import { LuArrowRight } from 'react-icons/lu';
import { categories } from '@/data/categories';
import SectionHeading from '../ui/SectionHeading';
export default function OurRange() {
  return (
    <section className="section pt-0!">
      <SectionHeading eyebrow="Browse our range" title="Choose by what you need." />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {categories
          .filter((c) => ['Chargers', 'Cables', 'Power banks', 'Cases'].includes(c.name))
          .map((c) => (
            <Link
              href={`/shop?category=${encodeURIComponent(c.name)}`}
              key={c.name}
              className="category-card"
            >
              <Image
                src={c.image}
                alt={c.name}
                width={320}
                height={260}
                quality={90}
                className="aspect-[1.2]!"
              />
              <div className="flex justify-between items-center p-3">
                <b className="text-sm">
                  {c.name === 'Cases' ? 'Protection' : c.name === 'Chargers' ? 'Charging' : c.name}
                </b>
                <span className="icon-button gold small">
                  <LuArrowRight size={15} />
                </span>
              </div>
            </Link>
          ))}
      </div>
    </section>
  );
}
