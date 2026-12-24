'use client';
import { useEffect, useState, type FormEvent, type ChangeEvent } from 'react';
import toast from 'react-hot-toast';
import { useAdminDispatch, useAdminSelector } from '@/redux/admin/hooks';
import {
  CreateCatalogItem,
  UpdateCatalogItem,
  DeleteCatalogItem,
} from '@/redux/admin/actions/catalogActions';
import type { AdminCategory } from '../lib/types';
import Modal from '../ui/Modal';
import { Field } from '../ui/Fields';
import Button from '../ui/Button';
import ProductThumb from '../ui/ProductThumb';
export default function CategoryEditor({
  category,
  onClose,
}: {
  category: AdminCategory;
  onClose: () => void;
}) {
  const dispatch = useAdminDispatch();
  const pending = useAdminSelector((state) => state.admin.pending.catalogWrite);
  const [name, setName] = useState(category.name);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState(category.image);
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  function handleImage(event: ChangeEvent<HTMLInputElement>) {
    const image = event.target.files?.[0];
    if (!image) return;
    if (
      !['image/jpeg', 'image/png', 'image/webp'].includes(image.type) ||
      image.size > 5 * 1024 * 1024
    ) {
      toast.error('Choose a JPG, PNG or WebP image up to 5 MB.');
      return;
    }
    setFile(image);
  }
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = { ...category, name, type: 'category' as const };
    const saved = await dispatch(
      category.id ? UpdateCatalogItem(value, file) : CreateCatalogItem(value, file),
    );
    if (saved) onClose();
  }
  async function handleDelete() {
    if (
      !window.confirm('Delete this category? Categories containing products must be emptied first.')
    )
      return;
    if (await dispatch(DeleteCatalogItem({ ...category, type: 'category' }))) onClose();
  }
  return (
    <Modal
      open
      onClose={() => {
        if (!pending) onClose();
      }}
      title={category.id ? 'Edit category' : 'Add category'}
    >
      <form className="space-y-4" onSubmit={handleSubmit}>
        <Field
          label="Category name"
          required
          maxLength={60}
          value={name}
          onChange={(event) => setName(event.target.value)}
          disabled={pending}
        />
        <ProductThumb src={preview} name={name} className="h-40 w-full" />
        <label className="block text-xs">
          Category image
          <input
            aria-label="Category image"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            required={!category.id}
            disabled={pending}
            onChange={handleImage}
            className="mt-2 block w-full text-xs"
          />
        </label>
        <p className="text-xs text-[#988c7b]">
          Renaming updates linked products and shop filters automatically. Move linked products
          before deleting a category.
        </p>
        <div className="flex gap-3">
          <Button type="submit" variant="gold" loading={pending}>
            Save category
          </Button>
          {category.id && (
            <Button variant="danger" onClick={handleDelete} disabled={pending}>
              Delete category
            </Button>
          )}
        </div>
      </form>
    </Modal>
  );
}
