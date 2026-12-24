'use client';
import Image from 'next/image';
import Link from 'next/link';
import { LuHeart, LuTrash2, LuLoaderCircle } from 'react-icons/lu';
import type { Product, ProductLine, OrderProduct } from '@/types';
import { products as catalog } from '@/data/products';
import { money } from '@/lib/money';
import { isSale } from '@/lib/pricing';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { RemoveFromCart, UpdateCartQuantity } from '@/redux/actions/cartActions';
import { ToggleWishlist } from '@/redux/actions/wishlistActions';
import Quantity from '../ui/Quantity';
import IconButton from '../ui/IconButton';
export default function SingleCartItem({
  line,
  readOnly = false,
  products = catalog,
  orderDiscount,
}: {
  line: ProductLine;
  readOnly?: boolean;
  products?: (Product | OrderProduct)[];
  orderDiscount?: { couponSavings: number; total: number; code: string | null };
}) {
  const p = products.find((p) => p.id === line.productId);
  const dispatch = useAppDispatch();
  const { pending, limits, summary, coupon } = useAppSelector((state) => state.cart);
  const wishlistPending = useAppSelector((s) => !!s.wishlist.pending[line.productId]);
  function handleWishlist() {
    const productId = line.productId;
    void dispatch(ToggleWishlist(productId));
  }
  const wished = useAppSelector((s) => s.wishlist.ids.includes(line.productId));
  if (!p) return null;
  const detail = readOnly ? orderDiscount : summary?.details.find((item) => item.id === line.id);
  const couponSavings = detail?.couponSavings || 0;
  return (
    <article className="soft-panel p-3 sm:p-4 flex items-center gap-3 sm:gap-5 flex-wrap">
      <Image
        src={p.images[0]}
        alt={p.name}
        width={145}
        height={100}
        className="w-[85px] sm:w-[135px] aspect-[1.35] object-cover rounded-xl"
        quality={90}
      />
      <div className="flex-1 min-w-[120px]">
        <Link className="text-xs sm:text-sm font-bold" href={`/product/${p.slug}`}>
          {p.name}
        </Link>
        <p
          className={
            'text-sm sm:text-lg font-extrabold ' +
            (couponSavings ? 'line-through text-gray-400' : '')
          }
        >
          {money(p.price * line.quantity)}
        </p>
        {couponSavings > 0 && (
          <div className="gold-text">
            <strong>{money(detail!.total)}</strong>
            <p className="text-xs">
              Coupon {readOnly ? orderDiscount?.code : coupon?.code}: −{money(couponSavings)}
            </p>
          </div>
        )}
        {isSale(p) && (
          <span className="gold-text text-[9px]">
            Sale {Math.round((1 - p.price / (p.originalPrice || p.price)) * 100)}% · coupon excluded
          </span>
        )}
      </div>
      {!readOnly && line.quantity > (limits[line.id] ?? ('stock' in p ? p.stock : 0)) && (
        <p role="alert" className="w-full text-xs text-red-700">
          Available quantity changed. Reduce this item to{' '}
          {limits[line.id] ?? ('stock' in p ? p.stock : 0)} or remove it.
        </p>
      )}
      {readOnly ? (
        <span className="muted text-xs">Qty: {line.quantity}</span>
      ) : (
        <div className="flex items-center gap-3 ml-auto">
          <Quantity
            disabled={pending['quantity:' + line.id]}
            value={line.quantity}
            max={limits[line.id] ?? ('stock' in p ? p.stock : 0)}
            label={`${'shortName' in p ? p.shortName : p.name} quantity`}
            onChange={(n) => dispatch(UpdateCartQuantity(line.id, n))}
          />
          <IconButton
            label={wished ? 'Remove from wishlist' : 'Save to wishlist'}
            small
            onClick={handleWishlist}
            disabled={wishlistPending}
            aria-busy={wishlistPending}
            active={wished}
          >
            {wishlistPending ? (
              <LuLoaderCircle size={17} className="animate-spin motion-reduce:animate-none" />
            ) : (
              <LuHeart size={17} fill={wished ? 'currentColor' : 'none'} />
            )}
          </IconButton>
          <IconButton
            label={`Remove ${p.name}`}
            disabled={pending['remove:' + line.id]}
            small
            onClick={() => dispatch(RemoveFromCart(line.id))}
          >
            <LuTrash2 size={17} />
          </IconButton>
        </div>
      )}
    </article>
  );
}
