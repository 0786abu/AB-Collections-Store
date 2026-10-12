'use client';
import { useEffect, useMemo, useState } from 'react';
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
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { resetFilters, setFilters } from '@/redux/slices/catalogSlice';
import { filterProducts } from '@/lib/catalog';
import { products } from '@/data/products';
import ShopToolbar from './ShopToolbar';
import FilterDrawer from './FilterDrawer';
import ProductCard from '../shared/ProductCard';
import BundleBanner from '../shared/BundleBanner';
import Breadcrumbs from '../ui/Breadcrumbs';
import EmptyState from '../ui/EmptyState';
import IconButton from '../ui/IconButton';
const tabs = [
  { name: 'All', label: 'All accessories', icon: LuGrid2X2 },
  { name: 'Chargers', label: 'Chargers', icon: LuPlug },
  { name: 'Cables', label: 'Cables', icon: LuCable },
  { name: 'Power banks', label: 'Power banks', icon: LuBatteryCharging },
  { name: 'Cases', label: 'Cases', icon: LuSmartphone },
  { name: 'Audio', label: 'Audio', icon: LuHeadphones },
];
export default function ShopView({
  category = 'All',
  collection = '',
  deals = false,
}: {
  category?: string;
  collection?: string;
  deals?: boolean;
}) {
  const dispatch = useAppDispatch();
  const { filters, sort } = useAppSelector((s) => s.catalog);
  const [drawer, setDrawer] = useState(false);
  const [page, setPage] = useState(1);
  const [list, setList] = useState(false);
  useEffect(() => {
    dispatch(resetFilters());
    dispatch(setFilters({ category, deals }));
    setPage(1);
  }, [category, deals, collection, dispatch]);
  const filtered = useMemo(
    () =>
      filterProducts(
        products.filter((p) =>
          collection === 'new'
            ? p.newArrival
            : collection === 'best'
              ? p.bestSeller
              : collection === 'premium'
                ? p.premium
                : true,
        ),
        filters,
        sort,
      ),
    [filters, sort, collection],
  );
  useEffect(() => {
    setPage(1);
  }, [filters, sort]);
  const pages = Math.ceil(filtered.length / 8);
  const shown = filtered.slice((page - 1) * 8, page * 8);
  return (
    <div className="container">
      <Breadcrumbs items={[{ label: 'Shop' }]} />
      <div className="page-heading flex justify-between items-end gap-5">
        <div>
          <h1>
            Find your next <span className="gold-text">everyday upgrade.</span>
          </h1>
          <p>Premium accessories for your devices. Simple. Useful. Always within reach.</p>
        </div>
        <span className="muted text-xs shrink-0 hidden sm:block">{filtered.length} products</span>
      </div>
      <div className="hidden lg:grid grid-cols-6 gap-3 mb-6">
        {tabs.map((t) => (
          <button
            key={t.name}
            className={`neu-button py-3! ${filters.category === t.name ? 'gold' : ''}`}
            onClick={() => dispatch(setFilters({ category: t.name }))}
          >
            <t.icon size={19} />
            {t.label}
          </button>
        ))}
      </div>
      <ShopToolbar onFilters={() => setDrawer(true)} list={list} onList={setList} />
      <FilterDrawer open={drawer} onClose={() => setDrawer(false)} />
      {shown.length ? (
        <div className={`product-grid ${list ? 'lg:grid-cols-2!' : ''}`}>
          {shown.map((p) => (
            <div key={p.id} className="min-w-0">
              {list ? (
                <>
                  <div className="hidden lg:block">
                    <ProductCard product={p} design='curved' />
                  </div>
                  <div className="lg:hidden">
                    <ProductCard product={p} design='curved' />
                  </div>
                </>
              ) : (
                <ProductCard product={p} design='curved' />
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
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
          >
            <LuArrowLeft size={15} />
          </IconButton>
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <IconButton
              small
              gold={n === page}
              label={`Page ${n}`}
              key={n}
              aria-current={n === page ? 'page' : undefined}
              onClick={() => {
                setPage(n);
                document.getElementById('main')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              {n}
            </IconButton>
          ))}
          <IconButton
            small
            label="Next page"
            disabled={page === pages}
            onClick={() => setPage((p) => p + 1)}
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
