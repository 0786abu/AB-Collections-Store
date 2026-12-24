'use client';
import { useState, type FormEvent } from 'react';
import { LuPlus, LuPencil } from 'react-icons/lu';
import { useAdminDispatch, useAdminSelector } from '@/redux/admin/hooks';
import {
  CreateCatalogItem,
  UpdateCatalogItem,
  DeleteCatalogItem,
} from '@/redux/admin/actions/catalogActions';
import type { AdminBrand } from '../lib/types';
import Panel from '../ui/Panel';
import { Field, Toggle } from '../ui/Fields';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
export default function BrandsPanel() {
  const state = useAdminSelector((state) => state.admin);
  const dispatch = useAdminDispatch();
  const [edit, setEdit] = useState<AdminBrand | null>(null);
  const [query, setQuery] = useState('');
  const pending = state.pending.catalogWrite;
  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!edit) return;
    const value = { ...edit, type: 'brand' as const };
    if (await dispatch(edit.id ? UpdateCatalogItem(value) : CreateCatalogItem(value)))
      setEdit(null);
  }
  async function handleDelete() {
    if (!edit || !window.confirm('Delete this brand? Move linked products first.')) return;
    if (await dispatch(DeleteCatalogItem({ ...edit, type: 'brand' }))) setEdit(null);
  }
  function handleToggle(brand: AdminBrand, active: boolean) {
    void dispatch(UpdateCatalogItem({ ...brand, active, type: 'brand' }));
  }
  return (
    <>
      <div className="mb-4 flex flex-wrap justify-between gap-3">
        <Field
          aria-label="Search brands"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search brands..."
        />
        <Button variant="gold" onClick={() => setEdit({ id: '', name: '', active: true })}>
          <LuPlus size={15} />
          Add brand
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {state.brands
          .filter((brand) => brand.name.toLowerCase().includes(query.toLowerCase()))
          .map((brand) => (
            <Panel key={brand.id}>
              <div className="flex items-center justify-between gap-3">
                <b className="text-[19px] tracking-tight text-[#746043]">{brand.name}</b>
                <Button small aria-label={'Edit ' + brand.name} onClick={() => setEdit(brand)}>
                  <LuPencil size={13} />
                </Button>
              </div>
              <p className="text-[11px] text-[#958977]">
                {state.products.filter((product) => product.brand === brand.name).length} products
              </p>
              <Toggle
                label={brand.active ? 'Active' : 'Inactive'}
                checked={brand.active}
                disabled={pending}
                onChange={(active) => handleToggle(brand, active)}
              />
            </Panel>
          ))}
      </div>
      {!state.brands.length && (
        <p role="status" className="text-xs">
          No brands yet. Add your first brand.
        </p>
      )}
      {edit && (
        <Modal
          open
          onClose={() => {
            if (!pending) setEdit(null);
          }}
          title={edit.id ? 'Edit brand' : 'Add brand'}
        >
          <form onSubmit={handleSave} className="space-y-4">
            <Field
              label="Brand name"
              required
              maxLength={60}
              value={edit.name}
              onChange={(event) => setEdit({ ...edit, name: event.target.value })}
              disabled={pending}
            />
            <Toggle
              label="Active"
              checked={edit.active}
              disabled={pending}
              onChange={(active) => setEdit({ ...edit, active })}
            />
            <div className="flex gap-3">
              <Button type="submit" variant="gold" loading={pending}>
                Save brand
              </Button>
              {edit.id && (
                <Button variant="danger" disabled={pending} onClick={handleDelete}>
                  Delete brand
                </Button>
              )}
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
