import Image from 'next/image';
import { LuArrowRight, LuMessagesSquare, LuPackage } from 'react-icons/lu';
import { products } from '@/data/products';
import Button from '../ui/Button';
export default function AboutHero() {
  return (
    <section className="relative overflow-hidden rounded-2xl min-h-[425px] flex items-center mt-5 bg-[#faf6ee]">
      <Image
        src="/images/editorial/bundle.webp"
        alt="Thoughtfully arranged charging and protection essentials"
        fill
        quality={95}
        sizes="1300px"
        className="object-cover object-right"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#faf7f1] via-[#faf7f1]/80 to-transparent" />
      <div className="relative z-10 p-7 sm:p-10 max-w-[670px]">
        <span className="eyebrow">About AB Collections</span>
        <h1>
          Everyday tech.
          <br />
          <span className="gold-text">Thoughtfully chosen.</span>
        </h1>
        <p className="muted text-sm max-w-md mt-4">
          Chargers, cables, power banks and protection—find the essentials for your everyday setup.
        </p>
        <div className="flex flex-wrap gap-3 mt-6">
          <Button href="/shop" variant="gold">
            Explore the collection <LuArrowRight />
          </Button>
          <Button href="/contact">
            <LuMessagesSquare size={18} />
            Need help choosing?
          </Button>
        </div>
        <span className="pill mt-5">
          <LuPackage size={17} />
          {products.length}+ curated products
        </span>
      </div>
    </section>
  );
}
