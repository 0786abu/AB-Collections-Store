'use client';
import { useEffect, useState } from 'react';
import { LuSearch, LuArrowRight, LuSlidersHorizontal } from 'react-icons/lu';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { setFilters } from '@/redux/slices/catalogSlice';
import { DEFAULT_FILTERS } from '@/lib/catalog';
import { money } from '@/lib/money';
import { products } from '@/data/products';
import type { CatalogFilters } from '@/types';
import Overlay from '../ui/Overlay';
import Button from '../ui/Button';
export default function FilterDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dispatch = useAppDispatch();
  const filters = useAppSelector((s) => s.catalog.filters);
  const [draft, setDraft] = useState<CatalogFilters>(filters);
  useEffect(() => {
    if (open) setDraft(filters);
  }, [open, filters]);
  const update = (value: Partial<CatalogFilters>) => setDraft((d) => ({ ...d, ...value }));
  return (
    <Overlay drawer open={open} onClose={onClose} title="Find your perfect fit">
      <div className="soft-panel gold-panel p-4 mb-6 flex gap-3 items-center">
        <LuSlidersHorizontal className="gold-text" size={23} />
        <p className="text-xs muted">A few details. A better match.</p>
      </div>
      <div className="space-y-6">
        <div>
          <label className="field-label" htmlFor="filter-search">
            Search products
          </label>
          <div className="relative">
            <LuSearch className="absolute left-4 top-4 muted" size={17} />
            <input
              id="filter-search"
              className="field pl-11!"
              value={draft.query}
              placeholder="Product or brand"
              onChange={(e) => update({ query: e.target.value })}
            />
          </div>
        </div>
        <div>
          <span className="field-label">Category</span>
          <div className="flex flex-wrap gap-2">
            {['All', ...new Set(products.map((p) => p.category))].map((c) => (
              <button
                key={c}
                className={`pill ${draft.category === c ? 'selected' : ''}`}
                onClick={() => update({ category: c })}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="field-label" htmlFor="filter-brand">
            Brand
          </label>
          <select
            id="filter-brand"
            className="field"
            value={draft.brand}
            onChange={(e) => update({ brand: e.target.value })}
          >
            {['All', ...new Set(products.map((p) => p.brand))].map((b) => (
              <option key={b} value={b}>
                {b === 'All' ? 'All brands' : b}
              </option>
            ))}
          </select>
        </div>
        <div>
          <div className="flex justify-between">
            <label className="field-label" htmlFor="filter-price">
              Maximum price
            </label>
            <b className="gold-text text-xs">{money(draft.maxPrice)}</b>
          </div>
          <input
            id="filter-price"
            className="w-full accent-[#b38b4d]"
            type="range"
            min="999"
            max="100000"
            step="1"
            value={draft.maxPrice}
            onChange={(e) => update({ maxPrice: Number(e.target.value) })}
          />
          <div className="flex justify-between muted text-[10px]">
            <span>Rs. 999</span>
            <span>Rs. 100,000</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="field-label" htmlFor="filter-connector">
              Connector
            </label>
            <select
              id="filter-connector"
              className="field"
              value={draft.connector}
              onChange={(e) => update({ connector: e.target.value })}
            >
              {['All', 'USB-C', 'USB-A', 'Lightning'].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="filter-condition">
              Condition
            </label>
            <select
              id="filter-condition"
              className="field"
              value={draft.condition}
              onChange={(e) => update({ condition: e.target.value })}
            >
              {['All', 'New', 'Pre-owned'].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>
        <label className="soft-panel p-4 flex items-center gap-3">
          <input
            className="checkbox"
            type="checkbox"
            checked={draft.deals}
            onChange={(e) => update({ deals: e.target.checked })}
          />
          <span>
            <b className="text-xs">Deals only</b>
            <span className="block muted text-[10px]">Show products with reduced prices</span>
          </span>
        </label>
      </div>
      <div className="divider mt-7 pt-6 flex gap-3">
        <Button onClick={() => setDraft({ ...DEFAULT_FILTERS })} className="flex-1">
          Reset
        </Button>
        <Button
          variant="gold"
          className="flex-1"
          onClick={() => {
            dispatch(setFilters(draft));
            onClose();
          }}
        >
          Apply filters <LuArrowRight size={16} />
        </Button>
      </div>
    </Overlay>
  );
}
