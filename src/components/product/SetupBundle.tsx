'use client';
import Image from 'next/image';
import { LuPlus, LuShoppingBag, LuArrowRight } from 'react-icons/lu';
import { useRouter } from 'next/navigation';
import type { Product } from '@/types';
import { products } from '@/data/products';
import { bundlePrice, BUNDLE_TIERS } from '@/lib/pricing';
import { money } from '@/lib/money';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { StartBundle, AddBundleToCart } from '@/redux/actions/bundleActions';
import { setCartDrawer } from '@/redux/slices/uiSlice';
import Button from '../ui/Button';

export default function SetupBundle({ product: p }: { product: Product }) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const loading = useAppSelector((s) => s.bundle.loading);
  const partner = products.find((x) => x.id === (p.id === 'p002' ? 'p001' : 'p002')) ?? products[0];
  const items = [p, partner];
  const totals = bundlePrice(items);
  return (
    <section className="soft-panel gold-panel p-5 mt-7">
      <h3>Complete your setup</h3>
      <p className="muted text-xs mt-1">Pair your essentials for a better everyday experience.</p>
      <div className="grid lg:grid-cols-[1.8fr_1fr_.9fr] gap-5 items-center mt-5">
        <div className="flex items-center gap-3">
          {items.map((item, i) => (
            <div key={item.id} className="contents">
              {i > 0 && <LuPlus className="gold-text" size={19} />}
              <div className="soft-panel flex-1 p-2 flex items-center gap-2">
                <Image
                  src={item.images[0]}
                  alt={item.name}
                  width={100}
                  height={100}
                  className="rounded-lg w-[45%] aspect-square object-cover"
                />
                <div>
                  <h4 className="text-[10px] line-clamp-2 font-bold">{item.name}</h4>
                  <b className="text-xs mt-2 block">{money(item.price)}</b>
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="soft-panel p-4">
          <span className="pill tinted text-[10px]!">2-product bundle · Save 5%</span>
          <div className="summary-row mt-2">
            <span>Subtotal</span>
            <strong>{money(totals.subtotal)}</strong>
          </div>
          <div className="summary-row gold-text">
            <span>You save</span>
            <b>{money(totals.savings)}</b>
          </div>
          <div className="flex justify-between font-bold mt-2 mb-3 text-sm">
            <span>Bundle total</span>
            <span className="gold-text">{money(totals.total)}</span>
          </div>
          <Button
            size="small"
            variant="gold"
            className="w-full"
            disabled={loading}
            onClick={async () => {
              dispatch(StartBundle(items.map((x) => x.id)));
              if (await dispatch(AddBundleToCart())) dispatch(setCartDrawer(true));
            }}
          >
            <LuShoppingBag size={15} />
            Add this bundle
          </Button>
        </div>
        <div className="soft-panel p-4">
          <b className="text-[11px]">Build a bigger bundle & save more</b>
          <div className="space-y-1 my-3">
            {BUNDLE_TIERS.map((t) => (
              <div className="flex justify-between text-[10px] pill w-full" key={t.count}>
                <span>{t.count} products</span>
                <b>{t.percent}%</b>
              </div>
            ))}
          </div>
          <button
            className="text-link text-[10px]!"
            onClick={() => {
              dispatch(StartBundle(items.map((x) => x.id)));
              router.push('/build-a-bundle');
            }}
          >
            Build your way <LuArrowRight size={13} />
          </button>
        </div>
      </div>
    </section>
  );
}
