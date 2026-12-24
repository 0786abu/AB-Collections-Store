'use client';
import { useState } from 'react';
import {
  LuPackage,
  LuCheck,
  LuFileText,
  LuPlus,
  LuGrid2X2,
  LuList,
  LuArchive,
} from 'react-icons/lu';
import { useAdminDispatch, useAdminSelector } from '@/redux/admin/hooks';
import { DeleteProduct, GetProducts, PublishProducts } from '@/redux/admin/actions/adminActions';
import PageHeader from '../ui/PageHeader';
import Button from '../ui/Button';
import StatCard from '../ui/StatCard';
import Panel from '../ui/Panel';
import { Field, Select } from '../ui/Fields';
import Pagination from '../ui/Pagination';
import Modal from '../ui/Modal';
import ProductsTable from './ProductsTable';
import ProductQuickView from './ProductQuickView';
import type { AdminProduct } from '../lib/types';
export default function ProductsPage() {
  const state = useAdminSelector((s) => s.admin);
  const dispatch = useAdminDispatch();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [brand, setBrand] = useState('All');
  const [condition, setCondition] = useState('All');
  const [status, setStatus] = useState('All');
  const [grid, setGrid] = useState(false);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [preview, setPreview] = useState<AdminProduct | null>(null);
  const [deleting, setDeleting] = useState<AdminProduct | null>(null);
  async function handleDelete() {
    if (deleting && (await dispatch(DeleteProduct(deleting)))) {
      setSelected((ids) => ids.filter((id) => id !== deleting.id));
      setDeleting(null);
    }
  }
  const [archive, setArchive] = useState<string[]>([]);
  const rows = state.products.filter(
    (p) =>
      `${p.name} ${p.sku}`.toLowerCase().includes(query.toLowerCase()) &&
      (category === 'All' || p.category === category) &&
      (brand === 'All' || p.brand === brand) &&
      (condition === 'All' || p.condition === condition) &&
      (status === 'All' || p.publication === status),
  );
  const size = grid ? 9 : 8;
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / size)));
  return (
    <>
      {state.error && (
        <div role="alert" className="mb-4 text-red-700">
          {state.error}{' '}
          <Button small onClick={() => dispatch(GetProducts())}>
            Reload products
          </Button>
        </div>
      )}
      {state.pending.products && <p role="status">Loading products…</p>}
      <PageHeader
        title="Your collection."
        subtitle="Manage the essentials your customers love."
        section="Products"
        actions={
          <Button href="/admin/products/new" variant="gold">
            <LuPlus size={17} />
            Add product
          </Button>
        }
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <StatCard label="Products" value={state.products.length} icon={LuPackage} />
        <StatCard
          label="Published"
          value={state.products.filter((p) => p.publication === 'Published').length}
          icon={LuCheck}
        />
        <StatCard
          label="Drafts"
          value={state.products.filter((p) => p.publication === 'Draft').length}
          icon={LuFileText}
        />
      </div>
      <Panel className="mb-4 p-3!">
        <div className="grid min-w-0 gap-2 sm:grid-cols-2 xl:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))_auto]">
          <Field
            placeholder="Search products or SKU..."
            aria-label="Search products"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
          <Select
            aria-label="Category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
          >
            <option value="All">All categories</option>
            {[
              ...new Set([
                ...state.categories.map((item) => item.name),
                ...state.products.map((item) => item.category),
              ]),
            ].map((name) => (
              <option key={name}>{name}</option>
            ))}
          </Select>
          <Select
            aria-label="Brand"
            value={brand}
            onChange={(e) => {
              setBrand(e.target.value);
              setPage(1);
            }}
          >
            <option value="All">All brands</option>
            {[
              ...new Set([
                ...state.brands.map((item) => item.name),
                ...state.products.map((item) => item.brand),
              ]),
            ].map((name) => (
              <option key={name}>{name}</option>
            ))}
          </Select>
          <Select
            aria-label="Condition"
            value={condition}
            onChange={(e) => {
              setCondition(e.target.value);
              setPage(1);
            }}
          >
            <option value="All">All conditions</option>
            <option>New</option>
            <option>Pre-owned</option>
          </Select>
          <Select
            aria-label="Publication"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="All">All statuses</option>
            <option>Published</option>
            <option>Draft</option>
            <option>Archived</option>
          </Select>
          <div className="flex gap-1">
            <Button
              onClick={() => {
                setGrid(true);
                setPage(1);
              }}
              variant={grid ? 'gold' : 'light'}
              aria-label="Grid view"
            >
              <LuGrid2X2 size={16} />
            </Button>
            <Button
              onClick={() => {
                setGrid(false);
                setPage(1);
              }}
              variant={!grid ? 'gold' : 'light'}
              aria-label="List view"
            >
              <LuList size={16} />
            </Button>
          </div>
        </div>
      </Panel>
      {selected.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#eee2ca] bg-[#fbf5e9] px-4 py-3">
          <span className="text-[12px] text-[#977039]">{selected.length} products selected</span>
          <div className="flex flex-wrap gap-2">
            <Button
              small
              variant="gold"
              loading={state.pending.publication}
              onClick={async () => {
                if (await dispatch(PublishProducts(selected, 'Published'))) setSelected([]);
              }}
            >
              Publish
            </Button>
            <Button small onClick={() => setArchive(selected)}>
              <LuArchive size={14} />
              Archive
            </Button>
            <Button small variant="quiet" onClick={() => setSelected([])}>
              Clear
            </Button>
          </div>
        </div>
      )}
      <Panel className="p-3! sm:p-4!">
        <ProductsTable
          products={rows.slice((current - 1) * size, current * size)}
          state={state}
          selected={selected}
          grid={grid}
          onSelect={(id) =>
            setSelected((ids) => (ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id]))
          }
          onDelete={setDeleting}
          onArchive={(id) => setArchive([id])}
          onPreview={setPreview}
        />
        <Pagination count={rows.length} page={current} size={size} onChange={setPage} />
      </Panel>
      {preview && (
        <ProductQuickView key={preview.id} product={preview} onClose={() => setPreview(null)} />
      )}
      <Modal
        open={!!deleting}
        onClose={() => {
          if (!state.pending.deleteProduct) setDeleting(null);
        }}
        title="Delete product?"
      >
        <p className="mb-4 text-sm">
          Delete {deleting?.name}? This permanently removes the product and its product images.
        </p>
        <Button variant="danger" loading={state.pending.deleteProduct} onClick={handleDelete}>
          Delete product
        </Button>
      </Modal>
      <Modal open={archive.length > 0} onClose={() => setArchive([])} title="Archive products?">
        <p className="text-[12px] leading-6 text-[#888071]">
          {archive.length} products will be hidden from new purchases. Existing order records will
          remain available.
        </p>
        <Button
          variant="gold"
          loading={state.pending.publication}
          onClick={async () => {
            if (await dispatch(PublishProducts(archive, 'Archived'))) {
              setArchive([]);
              setSelected([]);
            }
          }}
        >
          Archive products
        </Button>
      </Modal>
    </>
  );
}
