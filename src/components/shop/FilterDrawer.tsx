'use client';
import { useEffect, useState } from 'react';
import { LuSearch, LuArrowRight, LuSlidersHorizontal } from 'react-icons/lu';
import { DEFAULT_FILTERS } from '@/lib/catalog';
import { money } from '@/lib/money';
import type { ShopFilterOptions } from './shopFilters';
import type { CatalogFilters } from '@/types';
import Overlay from '../ui/Overlay';
import Button from '../ui/Button';
export default function FilterDrawer({
  open,
  onClose,
  collection,
  options,
  filters,
  onApply,
}: {
  open: boolean;
  onClose: () => void;
  collection: string;
  options: ShopFilterOptions;
  filters: CatalogFilters;
  onApply: (value: CatalogFilters, collection: string) => void;
}) {
  const [draftCollection, setDraftCollection] = useState(collection);
  const [draft, setDraft] = useState<CatalogFilters>(filters);
  useEffect(() => {
    if (open) {
      setDraft(filters);
      setDraftCollection(collection);
    }
  }, [open, filters, collection]);
  const update = (value: Partial<CatalogFilters>) => setDraft((d) => ({ ...d, ...value }));
  return (
    <Overlay drawer open={open} onClose={onClose} title="Find your perfect fit">
      <div className="soft-panel gold-panel p-4 mb-6 flex gap-3 items-center">
        <LuSlidersHorizontal className="gold-text" size={23} />
        <p className="text-xs muted">A few details. A better match.</p>
      </div>
      <div className="space-y-6">
        <fieldset className="space-y-3">
          <legend className="field-label">Collection</legend>
          {[
            ['new', 'New arrivals'],
            ['best', 'Best sellers'],
            ['premium', 'Premium'],
          ].map(([value, label]) => (
            <label key={value} className="flex items-center gap-2 text-xs muted">
              <input
                type="checkbox"
                className="checkbox"
                checked={draftCollection === value}
                onChange={(event) => setDraftCollection(event.target.checked ? value : '')}
              />
              {label}
            </label>
          ))}
        </fieldset>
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
            {['All', ...options.categories].map((c) => (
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
            {['All', ...options.brands].map((b) => (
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
              {['All', ...(options.attributes || [])].map((c) => (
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
        <Button
          onClick={() => {
            setDraft({ ...DEFAULT_FILTERS });
            setDraftCollection('');
          }}
          className="flex-1"
        >
          Reset
        </Button>
        <Button
          variant="gold"
          className="flex-1"
          onClick={() => {
            onApply(draft, draftCollection);
            onClose();
          }}
        >
          Apply filters <LuArrowRight size={16} />
        </Button>
      </div>
    </Overlay>
  );
}
