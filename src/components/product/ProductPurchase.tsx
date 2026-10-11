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
} from 'react-icons/lu';
import type { Product } from '@/types';
import { money, salePercent } from '@/lib/money';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { AddToCart } from '@/redux/actions/cartActions';
import { ToggleWishlist } from '@/redux/actions/accountActions';
import { toggleCompare } from '@/redux/slices/uiSlice';
import Button from '../ui/Button';
import Quantity from '../ui/Quantity';
export default function ProductPurchase({ product: p }: { product: Product }) {
  const [quantity, setQuantity] = useState(1);
  const router = useRouter();
  const dispatch = useAppDispatch();
  const wished = useAppSelector((s) => s.account.wishlist.includes(p.id));
  const loading = useAppSelector((s) => s.cart.loading);
  const compared = useAppSelector((s) => s.ui.compareIds.includes(p.id));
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
      <p className="muted text-sm leading-relaxed mt-5">{p.description}</p>
      {p.condition === 'Pre-owned' && (
        <p className="pill tinted mt-3">Pre-owned · Check the condition before choosing</p>
      )}
      <div className="mt-5">
        <Quantity value={quantity} onChange={setQuantity} max={p.stock} />
        <span className="muted text-[10px] ml-3">
          {p.stock > 0 ? 'Available to add' : 'Currently unavailable'}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3 mt-4">
        <Button
          variant="gold"
          disabled={loading || p.stock === 0}
          onClick={() => dispatch(AddToCart(p.id, quantity))}
        >
          <LuShoppingBag size={20} />
          Add to bag
        </Button>
        <Button
          variant="dark"
          disabled={loading || p.stock === 0}
          onClick={async () => {
            if (await dispatch(AddToCart(p.id, quantity))) router.push('/checkout');
          }}
        >
          Buy now <LuArrowRight />
        </Button>
      </div>
      <div className="flex flex-wrap gap-2 mt-3">
        <Button size="small" onClick={() => dispatch(ToggleWishlist(p.id))}>
          <LuHeart size={15} fill={wished ? '#b38b4d' : 'none'} />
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
