'use client';
import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  LuArrowLeft,
  LuArrowRight,
  LuCable,
  LuBatteryCharging,
  LuHeadphones,
  LuSmartphone,
  LuPlug,
  LuGrid2X2,
} from 'react-icons/lu';
import { useAppDispatch } from '@/redux/hooks';
import { setFilters, setSort } from '@/redux/slices/catalogSlice';
import { DEFAULT_FILTERS } from '@/lib/catalog';
import type { CatalogFilters, Product, SortOrder } from '@/types';
import { buildShopUrl, type ShopSelection, type ShopFilterOptions } from './shopFilters';
import ShopToolbar from './ShopToolbar';
import FilterDrawer from './FilterDrawer';
import ProductCard from '../shared/ProductCard';
import BundleBanner from '../shared/BundleBanner';
import Breadcrumbs from '../ui/Breadcrumbs';
import EmptyState from '../ui/EmptyState';
import IconButton from '../ui/IconButton';
import ShopProductSkeleton from './ShopProductSkeleton';

const categoryIcons: Record<string, typeof LuPlug> = {
  Chargers: LuPlug,
  Cables: LuCable,
  'Power banks': LuBatteryCharging,
  Cases: LuSmartphone,
  Audio: LuHeadphones,
};
export default function ShopView({
  filters,
  sort,
  collection,
  products,
  total,
  page,
  options,
}: ShopSelection & {
  products: Product[];
  total: number;
  page: number;
  options: ShopFilterOptions;
}) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [drawer, setDrawer] = useState(false);
  const [list, setList] = useState(false);
  const [isPending, startTransition] = useTransition();
  useEffect(() => {
    dispatch(setFilters(filters));
    dispatch(setSort(sort));
  }, [filters, sort, collection, dispatch]);

  function changeFilters(value: Partial<CatalogFilters>, nextCollection = collection) {
    startTransition(() => {
      router.push(
        buildShopUrl({ filters: { ...filters, ...value }, sort, collection: nextCollection }),
        {
          scroll: false,
        },
      );
    });
  }

  function changeCollection(value: string) {
    changeFilters({}, value);
  }

  function changeSort(value: SortOrder) {
    startTransition(() => {
      router.push(buildShopUrl({ filters, sort: value, collection }), { scroll: false });
    });
  }

  function clearFilters() {
    changeFilters({ ...DEFAULT_FILTERS }, '');
  }
  function changePage(value: number) {
    startTransition(() => {
      router.push(buildShopUrl({ filters, sort, collection, page: value }), { scroll: false });
    });
    document.getElementById('main')?.scrollIntoView({ behavior: 'smooth' });
  }
  const tabs = [
    { name: 'All', label: 'All accessories', icon: LuGrid2X2 },
    ...options.categories.map((name) => ({
      name,
      label: name,
      icon: categoryIcons[name] || LuGrid2X2,
    })),
  ];
  const pages = Math.ceil(total / 8);
  const shown = products;
  return (
    <div className="site-container">
      <Breadcrumbs items={[{ label: 'Shop' }]} />
      <div className="page-heading flex justify-between items-end gap-5">
        <div>
          <h1>
            Find your next <span className="gold-text">everyday upgrade.</span>
          </h1>
          <p>Premium accessories for your devices. Simple. Useful. Always within reach.</p>
        </div>
        <span className="muted text-xs shrink-0 hidden sm:block">{total} products</span>
      </div>
      <div className="hidden lg:grid grid-cols-6 gap-3 mb-6">
        {tabs.map((t) => (
          <button
            key={t.name}
            className={`neu-button py-3! ${filters.category === t.name ? 'gold' : ''}`}
            onClick={() => changeFilters({ category: t.name })}
          >
            <t.icon size={19} />
            {t.label}
          </button>
        ))}
      </div>
      <ShopToolbar
        collection={collection}
        onCollectionChange={changeCollection}
        brands={options.brands}
        attributes={options.attributes || []}
        filters={filters}
        sort={sort}
        onChangeFilters={changeFilters}
        onChangeSort={changeSort}
        onReset={clearFilters}
        onFilters={() => setDrawer(true)}
        list={list}
        onList={setList}
      />
      <FilterDrawer
        collection={collection}
        options={options}
        filters={filters}
        onApply={changeFilters}
        open={drawer}
        onClose={() => setDrawer(false)}
      />
      {isPending ? (
        <ShopProductSkeleton list={list} />
      ) : shown.length ? (
        <div className={`product-grid ${list ? 'lg:grid-cols-2!' : ''}`}>
          {shown.map((p) => (
            <div key={p.id} className="min-w-0">
              {list ? (
                <>
                  <div className="hidden lg:block">
                    <ProductCard product={p} design="curved" />
                  </div>
                  <div className="lg:hidden">
                    <ProductCard product={p} design="curved" />
                  </div>
                </>
              ) : (
                <ProductCard product={p} design="curved" />
              )}
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          title="A different search might help."
          message="Try another brand, category or price range to find your next essential."
          label="Browse all products"
        />
      )}
      {pages > 1 && (
        <nav className="flex justify-center gap-2 mt-7 mb-10" aria-label="Product pages">
          <IconButton
            small
            label="Previous page"
            disabled={isPending || page === 1}
            onClick={() => changePage(page - 1)}
          >
            <LuArrowLeft size={15} />
          </IconButton>
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <IconButton
              small
              gold={n === page}
              disabled={isPending}
              label={`Page ${n}`}
              key={n}
              aria-current={n === page ? 'page' : undefined}
              onClick={() => {
                changePage(n);
              }}
            >
              {n}
            </IconButton>
          ))}
          <IconButton
            small
            label="Next page"
            disabled={isPending || page === pages}
            onClick={() => changePage(page + 1)}
          >
            <LuArrowRight size={15} />
          </IconButton>
        </nav>
      )}
      <div className="mt-8">
        <BundleBanner />
      </div>
    </div>
  );
}
