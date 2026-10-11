'use client';
import { LuCheck, LuArrowRight, LuShoppingBag } from 'react-icons/lu';
import { useAppSelector } from '@/redux/hooks';
import { money } from '@/lib/money';
import Button from '../ui/Button';
export default function OrderConfirmation({ orderId }: { orderId: string }) {
  const order = useAppSelector((s) => s.account.orders.find((o) => o.id === orderId));
  const ready = useAppSelector((s) => s.ui.hydrated);
  return (
    <div className="container py-10">
      <div className="soft-panel gold-panel max-w-[700px] mx-auto text-center p-8 sm:p-14">
        <span className="icon-button gold w-20! h-20! mb-7">
          <LuCheck size={38} />
        </span>
        <span className="eyebrow">Your everyday, upgraded</span>
        <h1 className="text-[40px]!">
          All together.
          <br />
          <span className="gold-text">Order saved.</span>
        </h1>
        <p className="muted mt-4 mb-6">
          {ready && order
            ? `Your order ${order.id} is ready to view in your account.`
            : 'Your order details are available in My orders.'}
        </p>
        {order && (
          <div className="soft-panel p-5 mb-6 text-sm">
            <div className="flex justify-between mb-2">
              <span className="muted">Order reference</span>
              <b>{order.id}</b>
            </div>
            <div className="flex justify-between">
              <span className="muted">Total</span>
              <b className="gold-text">{money(order.total)}</b>
            </div>
          </div>
        )}
        <p className="muted text-xs mb-6">
          This local storefront records your order on this device. No payment or shipment is
          created.
        </p>
        <div className="flex justify-center flex-wrap gap-3">
          <Button href={order ? `/account/orders/${order.id}` : '/account/orders'} variant="gold">
            View order <LuArrowRight />
          </Button>
          <Button href="/shop">
            <LuShoppingBag size={17} />
            Continue shopping
          </Button>
        </div>
      </div>
    </div>
  );
}
