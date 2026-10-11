'use client';
import Image from 'next/image';
import { LuArrowRight, LuTrash2, LuGift } from 'react-icons/lu';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { setCartDrawer } from '@/redux/slices/uiSlice';
import { RemoveFromCart } from '@/redux/actions/cartActions';
import { products } from '@/data/products';
import { calculateCart, bundlePercent } from '@/lib/pricing';
import { money } from '@/lib/money';
import Overlay from '../ui/Overlay';
import Button from '../ui/Button';
import IconButton from '../ui/IconButton';
export default function CartDrawer() {
  const dispatch = useAppDispatch();
  const { lines, coupon } = useAppSelector((s) => s.cart);
  const open = useAppSelector((s) => s.ui.cartDrawer);
  const totals = calculateCart(lines, products, coupon);
  return (
    <Overlay drawer title="Your bag" open={open} onClose={() => dispatch(setCartDrawer(false))}>
      {!lines.length ? (
        <div className="text-center py-10">
          <LuGift className="gold-text mx-auto mb-5" size={40} />
          <h3>A little upgrade awaits.</h3>
          <p className="muted my-4">Find something for your everyday setup.</p>
          <Button onClick={() => dispatch(setCartDrawer(false))} href="/shop" variant="gold">
            Explore the shop
          </Button>
        </div>
      ) : (
        <>
          <div className="space-y-4">
            {lines.map((l) => {
              const ids = l.kind === 'bundle' ? l.productIds : [l.productId];
              const item = products.find((p) => p.id === ids[0]);
              return (
                item && (
                  <div
                    key={l.id}
                    className={`soft-panel p-4 ${l.kind === 'bundle' ? 'gold-panel' : ''}`}
                  >
                    <div className="flex gap-3">
                      <Image
                        src={item.images[0]}
                        alt={item.name}
                        width={80}
                        height={80}
                        className="rounded-xl w-20 h-20 object-cover"
                      />
                      <div className="flex-1">
                        <strong className="text-sm">
                          {l.kind === 'bundle' ? l.name : item.name}
                        </strong>
                        <p className="muted text-[11px] mt-1">
                          {l.kind === 'bundle'
                            ? `${ids.length} products · Save ${bundlePercent(ids.length)}%`
                            : `Quantity ${l.quantity}`}
                        </p>
                        <b className="gold-text text-sm">
                          {money(totals.details.find((x) => x.id === l.id)?.total ?? 0)}
                        </b>
                      </div>
                      <IconButton
                        label="Remove item"
                        small
                        onClick={() => dispatch(RemoveFromCart(l.id))}
                      >
                        <LuTrash2 size={14} />
                      </IconButton>
                    </div>
                    {l.kind === 'bundle' && (
                      <p className="text-[10px] muted mt-3">
                        {ids.map((id) => products.find((p) => p.id === id)?.shortName).join(' + ')}
                      </p>
                    )}
                  </div>
                )
              );
            })}
          </div>
          <div className="summary-total mt-8">
            <span>Estimated total</span>
            <strong>{money(totals.total)}</strong>
          </div>
          <p className="muted text-xs mt-2 mb-5">Delivery calculated at checkout.</p>
          <div onClick={() => dispatch(setCartDrawer(false))}>
            <Button href="/cart" variant="gold" className="w-full">
              View your bag <LuArrowRight />
            </Button>
          </div>
        </>
      )}
    </Overlay>
  );
}
