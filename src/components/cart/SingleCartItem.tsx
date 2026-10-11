'use client';
import Image from 'next/image';
import Link from 'next/link';
import { LuHeart, LuTrash2 } from 'react-icons/lu';
import type { Product, ProductLine } from '@/types';
import { products as catalog } from '@/data/products';
import { money } from '@/lib/money';
import { isSale } from '@/lib/pricing';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { RemoveFromCart, UpdateCartQuantity } from '@/redux/actions/cartActions';
import { ToggleWishlist } from '@/redux/actions/accountActions';
import Quantity from '../ui/Quantity';
import IconButton from '../ui/IconButton';
export default function SingleCartItem({
  line,
  readOnly = false,
  products = catalog,
}: {
  line: ProductLine;
  readOnly?: boolean;
  products?: Product[];
}) {
  const p = products.find((p) => p.id === line.productId);
  const dispatch = useAppDispatch();
  const wished = useAppSelector((s) => s.account.wishlist.includes(line.productId));
  if (!p) return null;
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
        <p className="text-sm sm:text-lg font-extrabold mt-1">{money(p.price * line.quantity)}</p>
        {isSale(p) && <span className="gold-text text-[9px]">Sale price · coupon excluded</span>}
      </div>
      {readOnly ? (
        <span className="muted text-xs">Qty: {line.quantity}</span>
      ) : (
        <div className="flex items-center gap-3 ml-auto">
          <Quantity
            value={line.quantity}
            max={p.stock}
            label={`${p.shortName} quantity`}
            onChange={(n) => dispatch(UpdateCartQuantity(line.id, n))}
          />
          <IconButton
            label={wished ? 'Remove from wishlist' : 'Save to wishlist'}
            small
            onClick={() => dispatch(ToggleWishlist(p.id))}
            active={wished}
          >
            <LuHeart size={17} fill={wished ? 'currentColor' : 'none'} />
          </IconButton>
          <IconButton
            label={`Remove ${p.name}`}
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
