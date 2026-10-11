'use client';
import { LuSlidersHorizontal, LuLayoutGrid, LuList, LuX } from 'react-icons/lu';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { setFilters, resetFilters, setSort } from '@/redux/slices/catalogSlice';
import { products } from '@/data/products';
import type { SortOrder } from '@/types';
import Button from '../ui/Button';
import IconButton from '../ui/IconButton';
export const sortOptions = [
  ['recommended', 'Recommended'],
  ['price-asc', 'Price: low to high'],
  ['price-desc', 'Price: high to low'],
  ['newest', 'New arrivals'],
  ['name', 'Name: A–Z'],
];
export default function ShopToolbar({
  onFilters,
  list,
  onList,
}: {
  onFilters: () => void;
  list: boolean;
  onList: (list: boolean) => void;
}) {
  const dispatch = useAppDispatch();
  const { filters, sort } = useAppSelector((s) => s.catalog);
  const count = Object.entries(filters).filter(([key, val]) =>
    key === 'maxPrice'
      ? Number(val) < 100000
      : key === 'deals'
        ? val
        : key === 'query'
          ? !!val
          : val !== 'All',
  ).length;
  return (
    <>
      <div className="filter-bar mb-3">
        <Button onClick={onFilters} className="lg:hidden! flex-1" size="small">
          <LuSlidersHorizontal size={16} />
          Filters {count > 0 && <span className="pill tinted p-1! text-[9px]!">{count}</span>}
        </Button>
        <div className="desktop-filters flex gap-2 flex-1 items-center">
          <select
            aria-label="Brand"
            className="field min-h-10! text-xs! w-[135px]!"
            value={filters.brand}
            onChange={(e) => dispatch(setFilters({ brand: e.target.value }))}
          >
            <option value="All">Brand</option>
            {[...new Set(products.map((p) => p.brand))].map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
          <select
            aria-label="Price range"
            className="field min-h-10! text-xs! w-[150px]!"
            value={filters.maxPrice}
            onChange={(e) => dispatch(setFilters({ maxPrice: Number(e.target.value) }))}
          >
            {[
              [100000, 'Price range'],
              [2000, 'Under Rs. 2,000'],
              [5000, 'Under Rs. 5,000'],
              [15000, 'Under Rs. 15,000'],
            ].map(([v, t]) => (
              <option key={v} value={v}>
                {t}
              </option>
            ))}
          </select>
          <select
            aria-label="Connector"
            className="field min-h-10! text-xs! w-[130px]!"
            value={filters.connector}
            onChange={(e) => dispatch(setFilters({ connector: e.target.value }))}
          >
            <option value="All">Connector</option>
            {['USB-C', 'USB-A', 'Lightning'].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <select
            aria-label="Condition"
            className="field min-h-10! text-xs! w-[135px]!"
            value={filters.condition}
            onChange={(e) => dispatch(setFilters({ condition: e.target.value }))}
          >
            <option value="All">Condition</option>
            <option>New</option>
            <option>Pre-owned</option>
          </select>
          <label className="flex gap-2 items-center whitespace-nowrap text-xs muted px-2">
            <input
              type="checkbox"
              className="checkbox"
              checked={filters.deals}
              onChange={(e) => dispatch(setFilters({ deals: e.target.checked }))}
            />
            Deals only
          </label>
        </div>
        <div className="flex-1 lg:flex-none flex items-center min-w-0 gap-2">
          <label className="sr-only" htmlFor="shop-sort">
            Sort by
          </label>
          <select
            id="shop-sort"
            className="field min-h-10! text-xs! lg:w-[185px]!"
            value={sort}
            onChange={(e) => dispatch(setSort(e.target.value as SortOrder))}
          >
            {sortOptions.map(([v, t]) => (
              <option key={v} value={v}>
                Sort by: {t}
              </option>
            ))}
          </select>
          <div className="desktop-filters flex gap-2">
            <IconButton small label="Grid view" gold={!list} onClick={() => onList(false)}>
              <LuLayoutGrid size={16} />
            </IconButton>
            <IconButton small label="List view" gold={list} onClick={() => onList(true)}>
              <LuList size={16} />
            </IconButton>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 items-center mb-5">
        <span className="pill tinted">
          {filters.category === 'All' ? 'All accessories' : filters.category}
        </span>
        {filters.brand !== 'All' && (
          <button className="pill" onClick={() => dispatch(setFilters({ brand: 'All' }))}>
            {filters.brand}
            <LuX size={12} />
          </button>
        )}
        {filters.deals && (
          <button className="pill" onClick={() => dispatch(setFilters({ deals: false }))}>
            Deals
            <LuX size={12} />
          </button>
        )}
        {count > 0 && (
          <button
            className="text-link underline text-[10px]!"
            onClick={() => dispatch(resetFilters())}
          >
            Reset all
          </button>
        )}
      </div>
    </>
  );
}
