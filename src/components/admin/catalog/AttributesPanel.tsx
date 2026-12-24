'use client';
import { useState, type FormEvent } from 'react';
import { LuPlus, LuPencil, LuX } from 'react-icons/lu';
import { useAdminDispatch, useAdminSelector } from '@/redux/admin/hooks';
import {
  CreateCatalogItem,
  UpdateCatalogItem,
  DeleteCatalogItem,
} from '@/redux/admin/actions/catalogActions';
import type { AdminCatalogItem } from '../lib/types';
import Panel, { panelTitle } from '../ui/Panel';
import Button from '../ui/Button';
import { Field } from '../ui/Fields';
import { Badge } from '../ui/Badge';
import Modal from '../ui/Modal';
export default function AttributesPanel() {
  const state = useAdminSelector((state) => state.admin);
  const dispatch = useAdminDispatch();
  const [name, setName] = useState('');
  const [edit, setEdit] = useState<AdminCatalogItem | null>(null);
  const pending = state.pending.catalogWrite;
  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (await dispatch(CreateCatalogItem({ id: '', name, type: 'attribute' }))) setName('');
  }
  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (edit && (await dispatch(UpdateCatalogItem(edit)))) setEdit(null);
  }
  async function handleDelete(item: AdminCatalogItem) {
    if (!window.confirm('Delete this attribute? Remove it from linked products first.')) return;
    await dispatch(DeleteCatalogItem(item));
  }
  return (
    <Panel>
      <h2 className={panelTitle}>Filter attributes</h2>
      <p className="text-[12px] leading-6 text-[#968a78]">
        Keep connector and feature labels consistent across your products.
      </p>
      <div className="my-5 flex flex-wrap gap-3">
        {state.attributes.map((item) => (
          <Badge key={item.id} className="px-3 py-2">
            {item.name}
            <button
              type="button"
              aria-label={'Edit ' + item.name}
              disabled={pending}
              onClick={() => setEdit(item)}
            >
              <LuPencil size={12} />
            </button>
            <button
              type="button"
              aria-label={'Delete ' + item.name}
              disabled={pending}
              onClick={() => void handleDelete(item)}
            >
              <LuX size={12} />
            </button>
          </Badge>
        ))}
      </div>
      <form onSubmit={handleAdd} className="flex flex-wrap gap-3">
        <Field
          label="New attribute"
          required
          maxLength={60}
          value={name}
          onChange={(event) => setName(event.target.value)}
          disabled={pending}
          placeholder="USB-C, Lightning..."
        />
        <Button type="submit" variant="gold" className="self-end" loading={pending}>
          <LuPlus size={14} />
          Add attribute
        </Button>
      </form>
      {edit && (
        <Modal
          open
          onClose={() => {
            if (!pending) setEdit(null);
          }}
          title="Edit attribute"
        >
          <form onSubmit={handleSave} className="space-y-4">
            <Field
              label="Attribute name"
              required
              maxLength={60}
              value={edit.name}
              onChange={(event) => setEdit({ ...edit, name: event.target.value })}
              disabled={pending}
            />
            <Button type="submit" variant="gold" loading={pending}>
              Save attribute
            </Button>
          </form>
        </Modal>
      )}
    </Panel>
  );
}
