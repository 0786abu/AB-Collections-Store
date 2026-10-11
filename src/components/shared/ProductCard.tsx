'use client';
import Image from 'next/image';
import Link from 'next/link';
import { LuHeart, LuShoppingBag, LuCheck, LuPlus, LuX } from 'react-icons/lu';
import type { Product } from '@/types';
import { money, salePercent } from '@/lib/money';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { AddToCart } from '@/redux/actions/cartActions';
import { ToggleWishlist } from '@/redux/actions/accountActions';
import { ToggleBundleItem } from '@/redux/actions/bundleActions';
import IconButton from '../ui/IconButton';
import Button from '../ui/Button';
export default function ProductCard({
  product: p,
  mode = 'default',
  selected = false,
  selecting = false,
  onSelect,
  horizontal = false,
  badge,
}: {
  product: Product;
  mode?: 'default' | 'bundle' | 'wishlist';
  selected?: boolean;
  selecting?: boolean;
  onSelect?: () => void;
  horizontal?: boolean;
  badge?: string;
}) {
  const dispatch = useAppDispatch();
  const wished = useAppSelector((s) => s.account.wishlist.includes(p.id));
  const loading = useAppSelector((s) => s.cart.loading);
  const sale = salePercent(p.price, p.originalPrice);
  const bundleSelected = useAppSelector((s) => s.bundle.selectedIds.includes(p.id));
  const isSelected = mode === 'bundle' ? bundleSelected : selected;
  return (
    <article
      className={`product-card ${horizontal ? 'horizontal' : ''} ${isSelected ? 'selected' : ''} ${p.condition === 'Pre-owned' ? 'featured' : ''}`}
    >
      <div className="product-stage">
        <Link href={`/product/${p.slug}`} aria-label={`View ${p.name}`}>
          <Image
            src={p.images[0]}
            alt={p.name}
            fill
            sizes={horizontal ? '180px' : '(max-width:767px) 46vw, (max-width:1023px) 30vw, 300px'}
            quality={90}
          />
        </Link>
        {sale > 0 && mode !== 'bundle' && <span className="card-ribbon">−{sale}%</span>}
        {(p.condition === 'Pre-owned' || badge) && (
          <span className="card-badge" style={sale > 0 ? { left: 45 } : undefined}>
            {p.condition === 'Pre-owned' ? 'Pre-owned' : badge}
          </span>
        )}
        {mode === 'bundle' && bundleSelected && (
          <span className="slot-number">
            <LuCheck size={14} />
          </span>
        )}
        <div className="card-heart">
          <IconButton
            small
            label={
              mode === 'wishlist'
                ? 'Remove from wishlist'
                : wished
                  ? 'Remove from wishlist'
                  : 'Save to wishlist'
            }
            active={wished}
            onClick={() => dispatch(ToggleWishlist(p.id))}
          >
            {mode === 'wishlist' ? (
              <LuX size={16} />
            ) : (
              <LuHeart size={16} fill={wished ? 'currentColor' : 'none'} />
            )}
          </IconButton>
        </div>
        {mode === 'wishlist' && selecting && (
          <input
            type="checkbox"
            aria-label={`Select ${p.name}`}
            checked={selected}
            onChange={onSelect}
            className="checkbox absolute left-3 top-3 z-10"
          />
        )}
      </div>
      <div className="card-body">
        <div className="card-brand">{p.brand}</div>
        <Link href={`/product/${p.slug}`} className="card-name">
          {p.name}
        </Link>
        {!horizontal && mode === 'default' && (
          <div className="card-tags flex flex-wrap gap-1 mt-2">
            {p.tags.slice(0, 2).map((t) => (
              <span className="pill py-1! px-2! text-[9px]!" key={t}>
                {t}
              </span>
            ))}
          </div>
        )}
        <div className="card-price-row flex justify-between items-end gap-2 mt-3">
          <div>
            <span className={`card-price ${sale ? 'gold-text' : ''}`}>{money(p.price)}</span>
            {sale > 0 && <span className="card-old ml-2">{money(p.originalPrice!)}</span>}
          </div>
          {mode === 'default' && (
            <IconButton
              label={`Add ${p.name} to bag`}
              gold
              onClick={() => dispatch(AddToCart(p.id))}
              disabled={loading || p.stock === 0}
            >
              <LuShoppingBag size={18} />
            </IconButton>
          )}
        </div>
        {mode === 'bundle' && (
          <Button
            variant={bundleSelected ? 'light' : 'gold'}
            className="card-bundle-button w-full mt-3"
            onClick={() => dispatch(ToggleBundleItem(p.id))}
          >
            {bundleSelected ? (
              <>
                <LuCheck size={15} /> Selected
              </>
            ) : (
              <>
                <LuPlus size={15} /> Add to bundle
              </>
            )}
          </Button>
        )}
        {mode === 'wishlist' && (
          <Button
            className="w-full mt-3 justify-between!"
            onClick={() => dispatch(AddToCart(p.id))}
            disabled={loading}
          >
            Add to bag{' '}
            <span className="icon-button gold small">
              <LuShoppingBag size={15} />
            </span>
          </Button>
        )}
      </div>
    </article>
  );
}
