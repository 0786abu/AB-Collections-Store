'use client';
import { useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import {
  LuSearch,
  LuArrowRight,
  LuMessagesSquare,
} from 'react-icons/lu';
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
      <section
        aria-labelledby="bundle-page-title"
        className="relative isolate overflow-hidden bg-white pb-7"
      >
        {/* Subtle background artwork */}
        <div
          aria-hidden="true"
          className="
      pointer-events-none absolute inset-y-0 right-0
      -z-10 hidden w-[48%] md:block
    "
        >
          <Image
            src="/images/editorial/bundle.webp"
            alt=""
            fill
            quality={90}
            sizes="48vw"
            className="object-cover object-right opacity-20"
          />

          <div
            className="
        absolute inset-0
        bg-[linear-gradient(90deg,#fff_0%,rgba(255,255,255,0.5)_55%,rgba(255,255,255,0.15)_100%)]
      "
          />

          <div
            className="
        absolute inset-0
        bg-[linear-gradient(180deg,#fff_0%,transparent_35%,#fff_100%)]
      "
          />
        </div>

        <div className="container relative">
          <Breadcrumbs items={[{ label: 'Build a bundle' }]} />

          <div className="mx-auto max-w-4xl py-3 text-center sm:py-4">
            <div className="mb-4 inline-flex items-center gap-3">
              <span aria-hidden="true" className="h-px w-7 bg-[#d4bd96]" />

              <span
                className="
            text-[9px] font-bold uppercase
            tracking-[0.25em] text-[#a47b3e]
          "
              >
                Build it your way
              </span>

              <span aria-hidden="true" className="h-px w-7 bg-[#d4bd96]" />
            </div>

            <h1
              id="bundle-page-title"
              className="
          text-[clamp(32px,4.1vw,52px)]!
          font-extrabold! leading-[1.12]!
          tracking-[-0.045em]! text-[#282921]
        "
            >
              Your essentials.{' '}
              <span
                className="
            block font-serif font-medium! italic
            tracking-[-0.035em] text-[#ae8346]
            sm:inline
          "
              >
                Your bundle.
              </span>
            </h1>

            <p
              className="
          mx-auto mt-3 max-w-[440px]
          text-[12px] leading-[1.8] text-[#898378]
          sm:text-[13px]
        "
            >
              Choose 2–5 eligible products.
              <br className="sm:hidden" /> Your savings grow with every pick.
            </p>
          </div>

          <div className="mx-auto mt-3 max-w-[850px] sm:mt-4">
            <div
              aria-hidden="true"
              className="
          mb-4 h-px
          bg-gradient-to-r from-transparent
          via-[#e1d3bc] to-transparent
        "
            />

            <BundleMilestones count={selected.length} />
          </div>
        </div>
      </section>
      {/* Full-width builder content; consistent alignment with the hero container. */}
      <div className="container relative mx-auto min-w-0 pb-14 pt-8 sm:pt-10 lg:pb-20">
        {/* Keep all five bundle slots on their own row; do not nest the picker beside them. */}
        <div className="min-w-0">
          <BundleSlots
            onAdd={() => {
              picker.current?.scrollIntoView({ behavior: 'smooth' });
              document.getElementById('bundle-search')?.focus({ preventScroll: true });
            }}
          />
        </div>

        {/* ONE grid: roomy catalog on the left, fixed-width summary on the right. */}
        <div className="mt-8 grid min-w-0 grid-cols-1 items-start gap-7 lg:mt-10 lg:grid-cols-[minmax(0,1fr)_minmax(260px,300px)] lg:gap-8 xl:gap-10">
          <section ref={picker} className="min-w-0 scroll-mt-24">
            <div className="mb-5 flex min-w-0 flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <h2 className="min-w-0 text-[clamp(22px,2.2vw,28px)]! leading-tight!">
                Find your next essential.
              </h2>
              <div className="relative w-full shrink-0 md:w-[220px] xl:w-[280px]">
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
            <div className="mb-4 flex w-full min-w-0 items-center gap-3">
              <div
                className="
      flex min-w-0 flex-1 gap-2
      overflow-x-auto overscroll-x-contain
      [scrollbar-width:none]
      [&::-webkit-scrollbar]:hidden
    "
              >
                {['All', 'Chargers', 'Cables', 'Power banks', 'Cases', 'Audio'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`
          pill shrink-0 whitespace-nowrap
          ${category === c ? 'selected' : ''}
        `}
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
                className="
      field hidden min-h-9! w-[155px]!
      shrink-0 text-[10px]! sm:block
    "
                aria-label="Sort bundle products"
                value={sort}
                onChange={(event) => {
                  setSort(event.target.value as SortOrder);
                }}
              >
                <option value="recommended">Sort: Recommended</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
              </select>
            </div>
            <div className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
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
          <aside className="min-w-0 lg:sticky lg:top-24">
            <BundleSummary />
          </aside>
        </div>

        {/* Help and FAQs belong below both main columns, not inside a grid cell. */}
        <div className="mt-12 grid min-w-0 grid-cols-1 gap-6 md:grid-cols-2 lg:mt-16">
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
                <LuMessagesSquare size={24} strokeWidth={1.5} aria-hidden="true" />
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
