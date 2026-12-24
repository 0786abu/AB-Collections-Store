'use client';
import { LuPencil, LuEye, LuArchive, LuTrash2 } from 'react-icons/lu';
import type { AdminProduct, AdminState } from '../lib/types';
import { availableStock, money, salePercent } from '../lib/utils';
import ProductThumb from '../ui/ProductThumb';
import { Badge, StatusBadge } from '../ui/Badge';
import Button from '../ui/Button';
import EmptyState from '../ui/EmptyState';
import Link from 'next/link';
export default function ProductsTable({
  products,
  state,
  selected,
  onSelect,
  onArchive,
  onDelete,
  onPreview,
  grid = false,
}: {
  products: AdminProduct[];
  state: AdminState;
  selected: string[];
  onSelect: (id: string) => void;
  onArchive: (id: string) => void;
  onDelete: (product: AdminProduct) => void;
  onPreview: (product: AdminProduct) => void;
  grid?: boolean;
}) {
  if (!products.length) return <EmptyState />;
  if (grid)
    return (
      <div className="grid min-w-0 grid-cols-2 gap-3 xl:grid-cols-3">
        {products.map((p) => (
          <div key={p.id} className="min-w-0 rounded-[18px] border border-[#ebe4d8] p-3">
            <ProductThumb src={p.images[0]} name={p.name} className="h-36 w-full" />
            <div className="my-3 flex flex-wrap items-center justify-between gap-2">
              <StatusBadge status={p.publication} />
              <input
                type="checkbox"
                checked={selected.includes(p.id)}
                onChange={() => onSelect(p.id)}
                aria-label={`Select ${p.name}`}
                className="size-4 accent-[#b38b4d]"
              />
            </div>
            <b className="line-clamp-2 block text-[12px] leading-5">{p.name}</b>
            <p className="text-[10px] text-[#8d8374]">{p.sku}</p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <strong className="text-[12px]">{money(p.price)}</strong>
              <Button href={`/admin/products/${p.id}/edit`} small>
                <LuPencil size={13} />
                Edit
              </Button>
              <Button
                small
                variant="danger"
                onClick={() => onDelete(p)}
                aria-label={`Delete ${p.name}`}
              >
                <LuTrash2 size={14} />
              </Button>
            </div>
          </div>
        ))}
      </div>
    );
  return (
    <div className="min-w-0 overflow-x-auto">
      <table className="w-full min-w-[850px] text-left text-[11px]">
        <thead>
          <tr className="bg-[#faf9f6] text-[10px] text-[#77736a]">
            {['Select', 'Product', 'Category', 'Price', 'Stock', 'Status', 'Actions'].map(
              (label) => (
                <th key={label} className="px-3 py-3 font-medium">
                  {label}
                </th>
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {products.map((p) => {
            const stock = availableStock(state, p);
            return (
              <tr
                key={p.id}
                className={
                  selected.includes(p.id)
                    ? 'border-b border-[#f0ebe3] bg-[#fcf7ed]'
                    : 'border-b border-[#f0ebe3]'
                }
              >
                <td className="px-3 py-4">
                  <input
                    type="checkbox"
                    checked={selected.includes(p.id)}
                    onChange={() => onSelect(p.id)}
                    aria-label={`Select ${p.name}`}
                    className="size-4 accent-[#b38b4d]"
                  />
                </td>
                <td className="px-3 py-4">
                  <div className="flex max-w-[290px] items-center gap-3">
                    <ProductThumb src={p.images[0]} name={p.name} />
                    <div className="min-w-0">
                      <b className="line-clamp-2 block text-[11px] leading-5">{p.name}</b>
                      <p className="text-[9px] text-[#999186]">SKU: {p.sku}</p>
                      {p.condition === 'Pre-owned' && <Badge tone="gray">Pre-owned</Badge>}
                    </div>
                  </div>
                </td>
                <td className="px-3 py-4 text-[#7f7b72]">{p.category}</td>
                <td className="whitespace-nowrap px-3 py-4">
                  <b>{money(p.price)}</b>
                  {salePercent(p) > 0 && (
                    <span className="block text-[9px] text-[#999186] line-through">
                      {money(p.originalPrice!)}
                    </span>
                  )}
                </td>
                <td className="px-3 py-4">
                  <Badge tone={stock <= 0 ? 'rose' : stock <= p.lowStock ? 'gold' : 'green'} dot>
                    {stock} available
                  </Badge>
                </td>
                <td className="px-3 py-4">
                  <StatusBadge status={p.publication} />
                </td>
                <td className="px-3 py-4">
                  <div className="flex gap-1">
                    <Button
                      small
                      href={`/admin/products/${p.id}/edit`}
                      className="size-8 min-h-8! px-0!"
                      aria-label={`Edit ${p.name}`}
                    >
                      <LuPencil size={14} />
                    </Button>
                    <Button
                      small
                      href={`/admin/products/${p.id}`}
                      // onClick={() => onPreview(p)}-
                      className="size-8 min-h-8! px-0!"
                      aria-label={`View ${p.name}`}
                    >
                      <LuEye size={15} />
                    </Button>
                    <Button
                      small
                      onClick={() => onArchive(p.id)}
                      className="size-8 min-h-8! px-0!"
                      aria-label={`Archive ${p.name}`}
                    >
                      <LuArchive size={14} />
                    </Button>
                    <Button
                      small
                      variant="danger"
                      onClick={() => onDelete(p)}
                      className="size-8 min-h-8! px-0!"
                      aria-label={`Delete ${p.name}`}
                    >
                      <LuTrash2 size={14} />
                    </Button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
