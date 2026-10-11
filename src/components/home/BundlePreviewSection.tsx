'use client';
import { useRouter } from 'next/navigation';
import { LuArrowRight } from 'react-icons/lu';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { AddBundleToCart } from '@/redux/actions/bundleActions';
import { setCartDrawer } from '@/redux/slices/uiSlice';
import { products } from '@/data/products';
import { bundlePrice } from '@/lib/pricing';
import { money } from '@/lib/money';
import BundleSlots from '../bundle/BundleSlots';
import BundleMilestones from '../bundle/BundleMilestones';
import Button from '../ui/Button';
export default function BundlePreviewSection() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { selectedIds, loading } = useAppSelector((s) => s.bundle);
  const items = products.filter((p) => selectedIds.includes(p.id));
  const totals = bundlePrice(items);
  return (
    <section className="container section">
      <div className="soft-panel gold-panel p-5 sm:p-7">
        <div className="flex flex-col sm:flex-row justify-between gap-4 mb-6">
          <div>
            <h2>Your essentials. Your bundle.</h2>
            <p className="muted text-xs mt-2">
              Pick 2–5 eligible products. Your savings grow with every pick.
            </p>
          </div>
          <Button href="/build-a-bundle" size="small">
            Explore the builder <LuArrowRight size={14} />
          </Button>
        </div>
        <BundleMilestones count={items.length} />
        <div className="grid lg:grid-cols-[3fr_1fr] gap-5 mt-5">
          <BundleSlots onAdd={() => router.push('/build-a-bundle')} />
          <div className="p-2">
            <b className="text-xs">{items.length} of 5 selected</b>
            <div className="summary-row mt-2">
              <span>Subtotal</span>
              <strong>{money(totals.subtotal)}</strong>
            </div>
            <div className="summary-row gold-text">
              <span>You save</span>
              <b>{money(totals.savings)}</b>
            </div>
            <p className="font-bold text-xs mt-3">Bundle total</p>
            <p className="gold-text text-[28px] font-extrabold mb-3">{money(totals.total)}</p>
            <Button
              variant="gold"
              className="w-full"
              disabled={items.length < 2 || loading}
              onClick={async () => {
                if (await dispatch(AddBundleToCart())) dispatch(setCartDrawer(true));
              }}
            >
              Add bundle to bag <LuArrowRight />
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
