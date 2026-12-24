'use client';
import { useState } from 'react';
import { LuPlus, LuPencil } from 'react-icons/lu';
import { useAdminDispatch, useAdminSelector } from '@/redux/admin/hooks';
import { GetCatalog } from '@/redux/admin/actions/catalogActions';
import type { AdminCategory } from '../lib/types';
import PageHeader from '../ui/PageHeader';
import Button from '../ui/Button';
import Panel, { panelTitle } from '../ui/Panel';
import Tabs from '../ui/Tabs';
import { Field } from '../ui/Fields';
import ProductThumb from '../ui/ProductThumb';
import { Badge } from '../ui/Badge';
import CategoryEditor from './CategoryEditor';
import BrandsPanel from './BrandsPanel';
import AttributesPanel from './AttributesPanel';
const tabs = ['Categories', 'Brands', 'Attributes'] as const;
export default function CatalogPage() {
  const state = useAdminSelector((s) => s.admin);
  const dispatch = useAdminDispatch();
  const [tab, setTab] = useState<(typeof tabs)[number]>('Categories');
  const [query, setQuery] = useState('');
  const [edit, setEdit] = useState<AdminCategory | null>(null);
  return (
    <>
      <PageHeader
        title="A place for every essential."
        subtitle="Organize your range for easier discovery."
        section="Categories & brands"
        actions={
          tab === 'Categories' && (
            <Button
              variant="gold"
              onClick={() => setEdit({ id: '', name: '', slug: '', image: '', active: true })}
            >
              <LuPlus size={17} />
              Add category
            </Button>
          )
        }
      />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Tabs items={tabs} value={tab} onChange={setTab} />
        {tab === 'Categories' && (
          <Field
            aria-label="Search categories"
            placeholder="Search categories..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        )}
      </div>
      {state.error && (
        <div role="alert" className="mb-4 text-sm text-red-700">
          {state.error}
          <Button small onClick={() => void dispatch(GetCatalog())}>
            Reload catalog
          </Button>
        </div>
      )}
      {state.pending.catalog && <p role="status">Loading catalog…</p>}

      {tab === 'Categories' && (
        <>
          <div className="grid min-w-0 grid-cols-2 gap-3 xl:grid-cols-4">
            {state.categories
              .filter((c) => c.name.toLowerCase().includes(query.toLowerCase()))
              .map((c) => {
                return (
                  <Panel key={c.id} className="relative p-3!">
                    <ProductThumb
                      src={c.image}
                      name={c.name}
                      className="h-32 w-full rounded-[14px] sm:h-40"
                      cover
                    />
                    <Button
                      small
                      className="absolute right-5 top-5 size-8 min-h-8! px-0!"
                      aria-label={`Edit ${c.name}`}
                      onClick={() => setEdit(c)}
                    >
                      <LuPencil size={14} />
                    </Button>
                    <h2 className="text-[14px]! font-bold! leading-5!">{c.name}</h2>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] text-[#968a78]">
                        {state.products.filter((p) => p.category === c.name).length} products
                      </span>
                    </div>
                    <p className="truncate text-[10px] text-[#a0988b]">/{c.slug}</p>
                  </Panel>
                );
              })}
            <button
              type="button"
              onClick={() => setEdit({ id: '', name: '', slug: '', image: '', active: true })}
              className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-[22px] border border-dashed border-[#d9c5a4] bg-[#fdfbf6] text-[#9d783b]"
            >
              <span className="grid size-12 place-items-center rounded-full border border-[#c9ae83]">
                <LuPlus size={25} />
              </span>
              <b className="text-[13px]">Add a category</b>
            </button>
          </div>
          <Panel className="mt-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className={panelTitle}>Filter attributes</h2>
                <p className="text-[11px] text-[#988c7b]">
                  Consistent labels for clearer product discovery.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {state.attributes.slice(0, 4).map((a) => (
                  <Badge key={a.id} tone="gray">
                    {a.name}
                  </Badge>
                ))}
              </div>
              <Button variant="quiet" onClick={() => setTab('Attributes')}>
                Manage attributes →
              </Button>
            </div>
          </Panel>
        </>
      )}
      {tab === 'Brands' && <BrandsPanel />}
      {tab === 'Attributes' && <AttributesPanel />}
      {edit && (
        <CategoryEditor key={edit.id || 'new'} category={edit} onClose={() => setEdit(null)} />
      )}
    </>
  );
}
