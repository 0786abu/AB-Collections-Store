'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LuGift, LuPencil, LuTrash2 } from 'react-icons/lu';
import type { BundleLine, Product, OrderProduct } from '@/types';
import { products as catalog } from '@/data/products';
import { bundlePrice, bundlePercent, BUNDLE_TIERS } from '@/lib/pricing';
import { money } from '@/lib/money';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { EditBundle } from '@/redux/actions/bundleActions';
import { UpdateCartQuantity, RemoveFromCart } from '@/redux/actions/cartActions';
import Quantity from '../ui/Quantity';
import IconButton from '../ui/IconButton';
export default function BundleCartItem({
  line,
  readOnly = false,
  products = catalog,
}: {
  line: BundleLine;
  readOnly?: boolean;
  products?: (Product | OrderProduct)[];
}) {
  const dispatch = useAppDispatch();
  const { pending, limits } = useAppSelector((state) => state.cart);
  const router = useRouter();
  const items = line.productIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is Product | OrderProduct => !!p);
  const totals = bundlePrice(items, line.quantity, line.discountPercent);
  return (
    <article className="soft-panel gold-panel p-4 sm:p-6">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="text-xl!">{line.name}</h3>
          <span className="pill tinted">
            {items.length} products · Save {line.discountPercent ?? bundlePercent(items.length)}%
          </span>
        </div>
        {!readOnly && (
          <div className="flex gap-3 items-center">
            <button
              className="text-link text-[11px]! whitespace-nowrap"
              onClick={() => {
                dispatch(EditBundle(line.id));
                router.push('/build-a-bundle');
              }}
            >
              <LuPencil size={15} />
              <span className="hidden sm:inline">Edit bundle</span>
            </button>
            <IconButton
              small
              label="Remove bundle"
              disabled={pending['remove:' + line.id]}
              onClick={() => dispatch(RemoveFromCart(line.id))}
            >
              <LuTrash2 size={15} />
            </IconButton>
          </div>
        )}
      </div>
      <div>
        {items.map((p, i) => (
          <div key={p.id} className={`flex items-center gap-3 sm:gap-5 py-3 ${i ? 'divider' : ''}`}>
            <Image
              src={p.images[0]}
              alt={p.name}
              width={135}
              height={110}
              className="rounded-xl object-cover w-[85px] sm:w-[125px] aspect-[1.15]"
              quality={90}
            />
            <div className="flex-1">
              <Link className="font-bold text-xs sm:text-sm" href={`/product/${p.slug}`}>
                {p.name}
              </Link>
              <p className="">
                <span className="pill tinted text-[9px]! py-1!">{line.quantity} included</span>
              </p>
            </div>
            <b className="text-xs sm:text-base shrink-0">{money(p.price * line.quantity)}</b>
          </div>
        ))}
      </div>
      {!readOnly && items.length < 5 && (
        <div className="soft-panel p-3 my-3 flex flex-col sm:flex-row gap-4 items-center">
          <LuGift className="gold-text hidden sm:block" size={23} />
          <p className="muted text-[11px] flex-1">
            Add{' '}
            {items.length === 4
              ? '1 more product'
              : `${Math.max(1, 3 - items.length)} more product`}{' '}
            to this bundle to unlock {items.length === 2 ? '10' : items.length === 3 ? '15' : '20'}
            %.
          </p>
          <div className="flex gap-5 text-[9px]">
            {BUNDLE_TIERS.map((t) => (
              <span
                key={t.count}
                className={t.count === items.length ? 'gold-text font-bold' : 'muted'}
              >
                {t.count} products
                <br />
                <b>{t.percent}%</b>
              </span>
            ))}
          </div>
        </div>
      )}
      <div className="divider pt-4 mt-2 flex flex-wrap justify-between items-center gap-3">
        {readOnly ? (
          <span className="muted text-xs">Bundle quantity: {line.quantity}</span>
        ) : (
          <div className="flex items-center gap-3">
            <span className="text-[11px] font-bold">Bundle quantity</span>
            <Quantity
              disabled={pending['quantity:' + line.id]}
              value={line.quantity}
              max={limits[line.id] ?? Math.min(...items.map((p) => ('stock' in p ? p.stock : 0)))}
              onChange={(n) => dispatch(UpdateCartQuantity(line.id, n))}
              label="bundle quantity"
            />
          </div>
        )}
        <div className="flex justify-between flex-1 sm:flex-none sm:justify-end items-center gap-4 sm:gap-6">
          <div className="text-xs">
            <b>{money(totals.subtotal)}</b>
            <span className="block muted text-[9px]">Original subtotal</span>
          </div>
          <div className="text-xs gold-text">
            <b>− {money(totals.savings)}</b>
            <span className="block text-[9px]">Bundle savings</span>
          </div>
          <div className="gold-text text-right">
            <b className="text-lg sm:text-2xl font-extrabold">{money(totals.total)}</b>
            <span className="block text-[9px]">Bundle total</span>
          </div>
        </div>
      </div>
    </article>
  );
}
