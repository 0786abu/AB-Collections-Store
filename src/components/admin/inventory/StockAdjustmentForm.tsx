'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { useAdminDispatch, useAdminSelector } from '@/redux/admin/hooks';
import { AdjustStock } from '@/redux/admin/actions/inventoryActions';
import { reservedStock } from '../lib/utils';
import Panel, { panelTitle } from '../ui/Panel';
import { Field, Select, Textarea } from '../ui/Fields';
import Button from '../ui/Button';
import ProductThumb from '../ui/ProductThumb';
export default function StockAdjustmentForm({ productId }: { productId: string }) {
  const state = useAdminSelector((s) => s.admin);
  const dispatch = useAdminDispatch();
  const product = state.products.find((p) => p.id === productId);
  const [type, setType] = useState('Restock');
  const [quantity, setQuantity] = useState(25);
  const [note, setNote] = useState('');
  useEffect(() => setNote(''), [productId]);
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const delta = ['Damage', 'Stock removal'].includes(type) ? -quantity : quantity;
    const values = { productId, delta, reason: type, note };
    if (await dispatch(AdjustStock(values))) setNote('');
  }
  if (!product) return null;
  const delta = ['Damage', 'Stock removal'].includes(type) ? -quantity : quantity;
  const after = product.stock + delta;
  return (
    <Panel>
      <h2 className={panelTitle}>Stock adjustment</h2>
      <div className="my-4 flex items-center gap-3 rounded-xl border border-[#eee7dc] p-3">
        <ProductThumb src={product.images[0]} name={product.name} />
        <div className="min-w-0">
          <b className="line-clamp-2 block text-[12px] leading-5">{product.name}</b>
          <p className="text-[10px] text-[#9a8f7d]">{product.sku}</p>
        </div>
      </div>
      {state.error && (
        <p role="alert" className="mb-4 text-xs text-red-700">
          {state.error}
        </p>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Select label="Adjustment type" value={type} onChange={(e) => setType(e.target.value)}>
            <option>Restock</option>
            <option>Stock correction</option>
            <option>Damage</option>
            <option>Stock removal</option>
          </Select>
          <Field
            label="Quantity"
            type="number"
            min="1"
            step="1"
            required
            value={quantity}
            onChange={(e) => setQuantity(Number(e.target.value))}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#f8f5ee] p-3 text-[12px]">
          <div>
            <span className="text-[#938b7c]">Before</span>
            <b className="ml-3">{product.stock}</b>
          </div>
          <div>
            <span className="text-[#938b7c]">After</span>
            <b className="ml-3">{after}</b>
          </div>
        </div>
        <p className="text-[10px] text-[#938b7c]">
          Reserved stock: {reservedStock(state.orders, productId)}
        </p>
        <Textarea
          label="Note (optional)"
          value={note}
          maxLength={300}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Reason for this adjustment..."
        />
        <Button
          type="submit"
          variant="gold"
          className="w-full"
          loading={state.pending.stock}
          disabled={
            !Number.isSafeInteger(quantity) ||
            quantity <= 0 ||
            !Number.isSafeInteger(after) ||
            after < 0
          }
        >
          Save adjustment
        </Button>
      </form>
      <p className="text-[10px] leading-5 text-[#998d79]">
        Every adjustment is recorded in history.
      </p>
    </Panel>
  );
}
