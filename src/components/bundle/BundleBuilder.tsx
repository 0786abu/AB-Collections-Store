'use client';
import { useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { LuSearch, LuArrowRight, LuMessagesSquare } from 'react-icons/lu';
import { useAppSelector } from '@/redux/hooks';
import { products } from '@/data/products';
import { filterProducts, DEFAULT_FILTERS } from '@/lib/catalog';
import type { SortOrder } from '@/types';
import BundleSlots from './BundleSlots';
import BundleMilestones from './BundleMilestones';
import BundleSummary from './BundleSummary';
import ProductCard from '../shared/ProductCard';
import Faq from '../shared/Faq';
import Button from '../ui/Button';
import Breadcrumbs from '../ui/Breadcrumbs';
export default function BundleBuilder() {
  const selected = useAppSelector((s) => s.bundle.selectedIds);
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortOrder>('recommended');
  const [limit, setLimit] = useState(6);
  const picker = useRef<HTMLElement>(null);
  const list = useMemo(
    () =>
      filterProducts(
        products.filter((p) => p.bundleEligible),
        { ...DEFAULT_FILTERS, query, category },
        sort,
      ),
    [query, category, sort],
  );
  const rest = list.filter((p) => !selected.includes(p.id));
  const recommended =
    sort === 'recommended'
      ? [
          ...['p006', 'p005', 'p004'].flatMap((id) => rest.filter((p) => p.id === id)),
          ...rest.filter((p) => !['p006', 'p005', 'p004'].includes(p.id)),
        ]
      : rest;
  const selectedFirst = [...list.filter((p) => selected.includes(p.id)), ...recommended];
  return (
    <>
      <section className="relative pb-7 overflow-hidden">
        <Image
          src="/images/editorial/bundle.webp"
          alt=""
          fill
          quality={90}
          sizes="100vw"
          className="object-cover opacity-25"
        />
        <div className="relative container">
          <Breadcrumbs items={[{ label: 'Build a bundle' }]} />
          <div className="text-center page-heading max-w-4xl mx-auto">
            <span className="eyebrow">Build it your way</span>
            <h1>
              Your essentials. <span className="gold-text">Your bundle.</span>
            </h1>
            <p>Choose 2–5 eligible products. Your savings grow with every pick.</p>
          </div>
          <div className="max-w-[1000px] mx-auto">
            <BundleMilestones count={selected.length} />
          </div>
        </div>
      </section>
      <div className="container">
        <BundleSlots
          onAdd={() => {
            picker.current?.scrollIntoView({ behavior: 'smooth' });
            document.getElementById('bundle-search')?.focus({ preventScroll: true });
          }}
        />
        <div className="grid lg:grid-cols-[2.2fr_1fr] gap-6 mt-8 items-start">
          <section ref={picker}>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
              <h2 className="text-[28px]!">Find your next essential.</h2>
              <div className="relative w-full sm:max-w-[300px]">
                <LuSearch className="absolute top-3.5 left-3 muted" size={15} />
                <input
                  id="bundle-search"
                  className="field min-h-10! pl-9! text-xs!"
                  placeholder="Search products or brands"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setLimit(6);
                  }}
                  aria-label="Search bundle products"
                />
              </div>
            </div>
            <div className="flex justify-between items-center gap-3 mb-4">
              <div className="flex gap-2 overflow-auto">
                {['All', 'Chargers', 'Cables', 'Power banks', 'Cases', 'Audio'].map((c) => (
                  <button
                    key={c}
                    className={`pill ${category === c ? 'selected' : ''}`}
                    onClick={() => {
                      setCategory(c);
                      setLimit(6);
                    }}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <select
                className="field min-h-9! text-[10px]! w-[155px]! shrink-0 hidden sm:block"
                aria-label="Sort bundle products"
                value={sort}
                onChange={(e) => setSort(e.target.value as SortOrder)}
              >
                <option value="recommended">Sort: Recommended</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
              </select>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {selectedFirst.slice(0, limit).map((p) => (
                <ProductCard key={p.id} product={p} mode="bundle" />
              ))}
            </div>
            {!list.length && (
              <div className="soft-panel p-10 text-center muted">
                Try another search to find your next essential.
              </div>
            )}
            {limit < list.length && (
              <div className="text-center mt-5">
                <Button onClick={() => setLimit((n) => n + 9)} size="small">
                  Show more products <LuArrowRight size={14} />
                </Button>
              </div>
            )}
          </section>
          <BundleSummary />
        </div>
        <div className="grid md:grid-cols-2 gap-6 mt-8">
          <div
  className="
    relative isolate grid gap-5 overflow-hidden
    rounded-[24px] border border-[#e7dccb]
    bg-[linear-gradient(120deg,#fcfaf6,#f6efe3)]
    p-5 sm:grid-cols-[minmax(0,1fr)_auto]
    sm:items-center sm:p-6
    shadow-[0_5px_18px_rgba(107,83,44,0.045),inset_0_1px_1px_#ffffff]
  "
>
  <div className="flex min-w-0 items-start gap-4 sm:items-center">
    <span
      className="
        grid size-12 shrink-0 place-items-center
        rounded-[16px] border border-white
        bg-[#f5ecdc] text-[#a77e3f]
        shadow-[inset_2px_2px_5px_#9b773d15,inset_-3px_-3px_7px_#ffffff]
        sm:size-14
      "
    >
      <LuMessagesSquare
        size={24}
        strokeWidth={1.5}
        aria-hidden="true"
      />
    </span>

    <div className="min-w-0">
      <span
        className="
          mb-2 block text-[9px] font-bold uppercase
          tracking-[0.2em] text-[#a78553]
        "
      >
        A little guidance
      </span>

      <h3
        className="
          text-[17px]! font-bold! leading-[1.3]!
          tracking-[-0.03em]! text-[#393a32]
          sm:text-[20px]!
        "
      >
        Need help choosing the right fit?
      </h3>

      <p className="mt-2 max-w-md text-[12px] leading-[1.8] text-[#827a6d]">
        Check your device, connector and product condition before adding.
      </p>
    </div>
  </div>

  <Button
    href="/contact"
    variant="gold"
    size="small"
    className="
      group/help min-h-11 w-full
      justify-center! rounded-full! px-5!
      sm:w-auto
    "
  >
    Ask us

    <LuArrowRight
      size={16}
      aria-hidden="true"
      className="
        transition-transform duration-200
        motion-safe:group-hover/help:translate-x-1
      "
    />
  </Button>
</div>
          <div>
            <h4 className="font-bold text-xs mb-3!">Frequently asked questions</h4>
            <Faq />
          </div>
        </div>
      </div>
    </>
  );
}
