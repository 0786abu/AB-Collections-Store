'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  LuShoppingBag,
  LuHeart,
  LuArrowRight,
  LuRepeat2,
  LuCircleHelp,
  LuZap,
  LuCable,
  LuPackage,
  LuStar,
  LuLoaderCircle,
} from 'react-icons/lu';
import type { Product } from '@/types';
import { money, salePercent } from '@/lib/money';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { AddToCart } from '@/redux/actions/cartActions';
import { ToggleWishlist } from '@/redux/actions/wishlistActions';
import { toggleCompare } from '@/redux/slices/uiSlice';
import Button from '../ui/Button';
import Quantity from '../ui/Quantity';
export default function ProductPurchase({ product: p }: { product: Product }) {
  async function handleAddToCart() {
    return dispatch(AddToCart(p.id, quantity));
  }
  function handleWishlist() {
    const productId = p.id;
    void dispatch(ToggleWishlist(productId));
  }
  async function handleBuyNow() {
    if (await handleAddToCart()) router.push('/checkout');
  }

  const [quantity, setQuantity] = useState(1);
  const router = useRouter();
  const dispatch = useAppDispatch();
  const wishlistPending = useAppSelector((s) => !!s.wishlist.pending[p.id]);
  const wished = useAppSelector((s) => s.wishlist.ids.includes(p.id));
  const loading = useAppSelector((s) => !!s.cart.pending['add:' + p.id]);
  const compared = useAppSelector((s) => s.ui.compareIds.includes(p.id));
  const used = useAppSelector((state) =>
    state.cart.lines.reduce(
      (n, line) =>
        n +
        ((line.kind === 'bundle' ? line.productIds : [line.productId]).includes(p.id)
          ? line.quantity
          : 0),
      0,
    ),
  );
  const remaining = Math.max(0, p.stock - used);
  const sale = salePercent(p.price, p.originalPrice);
  return (
    <div className="pt-2">
      <span className="eyebrow">{p.brand}</span>
      <h1 className="text-[30px]! lg:text-[40px]! leading-[1.08]!">{p.name}</h1>
      <div className="flex flex-wrap gap-2 mt-4">
        {p.tags.map((t) => (
          <span className="pill" key={t}>
            {t}
          </span>
        ))}
      </div>
      <div className="flex items-center flex-wrap gap-3 mt-5">
        <strong className="gold-text text-[38px] font-extrabold tracking-tighter">
          {money(p.price)}
        </strong>
        {sale > 0 && (
          <>
            <span className="muted text-sm line-through">{money(p.originalPrice!)}</span>
            <span className="pill tinted">−{sale}%</span>
          </>
        )}
      </div>
      <a href="#reviews" className="text-link underline mt-2">
        <LuStar fill="currentColor" size={14} />
        See customer reviews <LuArrowRight size={13} />
      </a>
      <p className="muted text-sm leading-relaxed">{p.description}</p>
      {p.condition === 'Pre-owned' && (
        <p className="pill tinted">Pre-owned · Check the condition before choosing</p>
      )}
      <div className="mt-5">
        <Quantity value={quantity} onChange={setQuantity} max={remaining} />
        <span className="muted text-[10px] ml-3">
          {p.stock > 0 ? 'Available to add' : 'Currently unavailable'}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3 mt-4">
        <Button variant="gold" disabled={loading || remaining < quantity} onClick={handleAddToCart}>
          <LuShoppingBag size={20} />
          Add to bag
        </Button>
        <Button variant="dark" disabled={loading || p.stock === 0} onClick={handleBuyNow}>
          Buy now <LuArrowRight />
        </Button>
      </div>
      <div className="flex flex-wrap gap-2 mt-3">
        <Button
          size="small"
          onClick={handleWishlist}
          disabled={wishlistPending}
          aria-busy={wishlistPending}
        >
          <>
            {wishlistPending ? (
              <LuLoaderCircle size={15} className="animate-spin motion-reduce:animate-none" />
            ) : (
              <LuHeart size={15} fill={wished ? '#b38b4d' : 'none'} />
            )}
          </>
          {wished ? 'Saved to wishlist' : 'Add to wishlist'}
        </Button>
        <Button size="small" onClick={() => dispatch(toggleCompare(p.id))}>
          <LuRepeat2 size={15} />
          {compared ? 'Comparing' : 'Compare'}
        </Button>
        <Button href="/contact" size="small">
          <LuCircleHelp size={15} />
          Need help choosing? <LuArrowRight size={12} />
        </Button>
      </div>
      {compared && (
        <Link href="/compare" className="text-link mt-3">
          Open your comparison <LuArrowRight size={14} />
        </Link>
      )}
      <div className="divider mt-6 pt-5 grid grid-cols-4 gap-2">
        {[
          { icon: LuZap, title: p.tags[0], text: 'Key detail' },
          { icon: LuCable, title: p.category, text: 'Product type' },
          { icon: LuPackage, title: 'Considered design', text: 'Everyday essentials' },
          { icon: LuStar, title: p.brand, text: 'Product brand' },
        ].map((t) => (
          <div key={t.title} className="flex gap-2">
            <span className="gold-text mt-1">
              <t.icon size={20} />
            </span>
            <div>
              <b className="block text-[9px]">{t.title}</b>
              <span className="muted text-[8px]">{t.text}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
