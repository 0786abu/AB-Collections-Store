'use client';
import { useState } from 'react';
import { LuTicket, LuX } from 'react-icons/lu';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { ApplyCoupon } from '@/redux/actions/cartActions';
import { setCoupon } from '@/redux/slices/cartSlice';
import Button from '../ui/Button';
export default function CouponForm() {
  const dispatch = useAppDispatch();
  const { coupon, loading } = useAppSelector((s) => s.cart);
  const [code, setCode] = useState('');
  async function apply() {
    if (code.trim() && (await dispatch(ApplyCoupon(code)))) setCode('');
  }
  return (
    <div className="divider pt-5 mt-5">
      <label className="text-xs font-bold flex gap-2 items-center mb-3" htmlFor="coupon-code">
        <LuTicket className="gold-text" size={17} />
        Have a coupon?
      </label>
      {coupon ? (
        <div className="pill tinted w-full justify-between!">
          <b>{coupon.code}</b>
          <button
            type="button"
            onClick={() => dispatch(setCoupon(null))}
            aria-label="Remove coupon"
          >
            <LuX size={16} />
          </button>
        </div>
      ) : (
        <div className="flex gap-2">
          <input
            id="coupon-code"
            className="field flex-1 min-w-0 text-xs!"
            placeholder="Enter code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                e.stopPropagation();
                void apply();
              }
            }}
          />
          <Button disabled={loading || !code.trim()} size="small" onClick={apply}>
            Apply
          </Button>
        </div>
      )}
      <p className="muted text-[10px] mt-3">
        Coupons apply to full-price individual items. Bundle and sale prices keep their own savings.
      </p>
    </div>
  );
}
