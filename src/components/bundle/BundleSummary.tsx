'use client';
import { LuShoppingBag, LuRotateCcw, LuTruck, LuArrowRight } from 'react-icons/lu';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { AddBundleToCart } from '@/redux/actions/bundleActions';
import { resetBundle } from '@/redux/slices/bundleSlice';
import { setCartDrawer } from '@/redux/slices/uiSlice';
import type { Product } from '@/types';
import { bundlePrice } from '@/lib/pricing';
import { money } from '@/lib/money';
import Button from '../ui/Button';
export default function BundleSummary({ products }: { products: Product[] }) {
  const dispatch = useAppDispatch();
  const { selectedIds, loading, editingId } = useAppSelector((s) => s.bundle);
  const items = products.filter((p) => selectedIds.includes(p.id));
  const totals = bundlePrice(items);
  return (
    <aside className="summary sticky-summary">
      <div className="flex justify-between items-center">
        <h3>Your bundle</h3>
        <span className="muted text-xs">{items.length} of 5 products</span>
      </div>
      <span className="pill tinted mt-4">
        <LuShoppingBag size={14} />
        {totals.percent ? `${totals.percent}% OFF UNLOCKED` : 'CHOOSE 2–5 PRODUCTS'}
      </span>
      <div className="mt-6">
        <div className="summary-row">
          <span>Products subtotal</span>
          <strong>{money(totals.subtotal)}</strong>
        </div>
        <div className="summary-row gold-text">
          <span>Bundle discount ({totals.percent}%)</span>
          <b>− {money(totals.savings)}</b>
        </div>
      </div>
      <div className="summary-total block!">
        <b className="text-xs">Bundle total</b>
        <strong className="block text-[37px]! leading-tight!">{money(totals.total)}</strong>
      </div>
      <div className="pill tinted w-full mt-4 justify-start! px-4! py-3! text-sm! font-bold">
        <LuShoppingBag size={23} />
        You save {money(totals.savings)}
      </div>
      <Button
        className="w-full mt-4"
        variant="gold"
        disabled={items.length < 2 || loading}
        onClick={async () => {
          if (await dispatch(AddBundleToCart(undefined, products))) dispatch(setCartDrawer(true));
        }}
      >
        <LuShoppingBag size={21} />
        {loading ? 'Adding…' : editingId ? 'Save your bundle' : 'Add bundle to bag'}
        <LuArrowRight />
      </Button>
      <p className="muted text-[10px] text-center">
        Your products are added together as one bundle.
      </p>
      <Button
        className="w-full mt-3"
        variant="ghost"
        size="small"
        onClick={() => dispatch(resetBundle())}
      >
        <LuRotateCcw size={14} />
        Reset selection
      </Button>
      <div className="divider mt-5 pt-5">
        <b className="text-sm">
          {items.length === 5
            ? 'You’ve unlocked your best savings.'
            : `Pick ${5 - items.length} more to reach 20%`}
        </b>
        <div className="flex justify-between mt-4 mb-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <span
              key={n}
              className={`h-3 w-3 rounded-full border-2 ${n <= items.length ? 'border-gold bg-gold' : 'border-stone-300'}`}
            />
          ))}
        </div>
        <p className="muted text-[11px]">
          Your bundle discount follows the number of products selected.
        </p>
      </div>
      <div className="divider flex items-center gap-3 mt-5 pt-5 text-xs muted">
        <LuTruck size={24} />
        Delivery calculated at checkout.
      </div>
    </aside>
  );
}
