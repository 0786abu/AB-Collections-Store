'use client';
import { LuShoppingBag, LuArrowRight, LuArrowLeft, LuTag, LuInfo } from 'react-icons/lu';
import { useAppSelector } from '@/redux/hooks';
import { products } from '@/data/products';
import { calculateCart } from '@/lib/pricing';
import { money } from '@/lib/money';
import CouponForm from './CouponForm';
import Button from '../ui/Button';
export default function OrderSummary({
  delivery = 0,
  checkout = false,
  children,
}: {
  delivery?: number;
  checkout?: boolean;
  children?: React.ReactNode;
}) {
  const { lines, coupon } = useAppSelector((s) => s.cart);
  const totals = calculateCart(lines, products, coupon, delivery);
  return (
    <aside className="summary sticky-summary">
      <h3>Order summary</h3>
      <div className="mt-4">
        <div className="summary-row">
          <span>Products subtotal</span>
          <strong>{money(totals.subtotal)}</strong>
        </div>
        {totals.bundleSavings > 0 && (
          <div className="summary-row gold-text">
            <span>Bundle savings</span>
            <b>− {money(totals.bundleSavings)}</b>
          </div>
        )}
        {coupon && (
          <div className="summary-row gold-text">
            <span>Coupon {coupon.code}</span>
            <b>− {money(totals.couponSavings)}</b>
          </div>
        )}
        <div className="summary-row">
          <span>Delivery</span>
          <span className="text-right text-xs">
            {checkout
              ? delivery
                ? money(delivery)
                : 'Collection · free'
              : 'Calculated at checkout'}
          </span>
        </div>
      </div>
      <div className="summary-total">
        <b className="text-sm">{checkout ? 'Grand total' : 'Estimated total'}</b>
        <strong>{money(totals.total)}</strong>
      </div>
      {!checkout && <p className="muted text-[11px] mt-1">Before delivery charges.</p>}
      {totals.bundleSavings + totals.couponSavings > 0 && (
        <div className="pill tinted w-full justify-start! px-3! py-3! mt-4 whitespace-normal!">
          <LuTag size={17} />
          <span>
            You save <b>{money(totals.bundleSavings + totals.couponSavings)}</b> on this bag.
          </span>
        </div>
      )}
      {coupon && !totals.couponValid && (
        <p className="text-[10px] gold-text mt-3">
          This coupon currently has no eligible amount. Add full-price individual items or remove
          the code.
        </p>
      )}
      <CouponForm />
      {children ?? (
        <>
          <Button href="/checkout" variant="gold" className="w-full mt-5">
            <LuShoppingBag size={20} />
            Proceed to checkout <LuArrowRight />
          </Button>
          <Button href="/shop" className="w-full mt-3">
            <LuArrowLeft size={16} />
            Continue shopping
          </Button>
        </>
      )}
      <p className="muted text-[10px] text-center flex justify-center items-center gap-2 mt-5">
        <LuInfo size={14} />
        Delivery options are shown at checkout.
      </p>
    </aside>
  );
}
