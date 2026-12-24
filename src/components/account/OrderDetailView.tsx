'use client';
import { GetOrder, ResumeOrderPayment } from '@/redux/actions/orderActions';
import { useEffect, useState } from 'react';
import { LuFileDown, LuHeadphones, LuMapPin, LuPencil, LuArrowRight } from 'react-icons/lu';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { CancelOrder } from '@/redux/actions/accountActions';
import { money } from '@/lib/money';
import BundleCartItem from '../cart/BundleCartItem';
import SingleCartItem from '../cart/SingleCartItem';
import ShipmentTimeline from './ShipmentTimeline';
import OrderStatusBadge from './OrderStatusBadge';
import Breadcrumbs from '../ui/Breadcrumbs';
import Button from '../ui/Button';
import EmptyState from '../ui/EmptyState';
import Overlay from '../ui/Overlay';
import StripePayment from '../checkout/StripePayment';
export default function OrderDetailView({ id }: { id: string }) {
  const dispatch = useAppDispatch();
  const [loaded, setLoaded] = useState(false);
  const [clientSecret, setClientSecret] = useState('');
  const loading = useAppSelector((s) => s.account.loading);
  const error = useAppSelector((s) => s.account.error);
  useEffect(() => {
    setLoaded(false);
    void dispatch(GetOrder(id)).then(() => setLoaded(true));
    const timer = setInterval(() => void dispatch(GetOrder(id)), 30000);
    return () => clearInterval(timer);
  }, [id, dispatch]);
  const order = useAppSelector((s) => s.account.orders.find((o) => o.id === id));
  const [cancel, setCancel] = useState(false);
  if (!order && !loaded) return <p role="status">Loading order…</p>;
  if (!order)
    return (
      <EmptyState
        title="We couldn’t find that order."
        message={error || 'Open your order list and choose an order to see its details.'}
        href="/account/orders"
        label="My orders"
      />
    );
  const o = order;
  function download() {
    const text = [
      `AB COLLECTIONS — ORDER ${o.id}`,
      `Placed: ${new Date(o.placedAt).toLocaleString('en-GB')}`,
      `Status: ${o.status}`,
      ...o.lines.flatMap((l) =>
        l.kind === 'bundle'
          ? [
              `${l.name} (bundle × ${l.quantity})`,
              ...l.productIds.map((id) => `  ${o.products.find((p) => p.id === id)?.name}`),
            ]
          : [`${o.products.find((p) => p.id === l.productId)?.name} × ${l.quantity}`],
      ),
      '',
      `Products subtotal: ${money(o.subtotal)}`,
      `Bundle savings: -${money(o.bundleSavings)}`,
      `Coupon savings: -${money(o.couponSavings)}`,
      `Delivery: ${money(o.delivery)}`,
      `Grand total: ${money(o.total)}`,
      '',
      `Delivery: ${o.address.name}, ${o.address.street}, ${o.address.city}, ${o.address.province}`,
      `Payment: ${o.payment === 'Stripe' ? 'Online payment' : 'Cash on delivery'}`,
      o.isSample ? 'Sample order' : 'Order saved in your account',
    ].join('\n');
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${o.id}-summary.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <>
      <Breadcrumbs
        items={[
          { label: 'Account', href: '/account' },
          { label: 'My orders', href: '/account/orders' },
          { label: `#${o.id}` },
        ]}
      />
      <div className="page-heading flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap gap-3 items-center">
            <h1 className="text-[24px]! sm:text-[34px]! break-all">Order #{o.id}</h1>
            <OrderStatusBadge status={o.status} />
          </div>
          <p>
            Placed on{' '}
            {new Date(o.placedAt).toLocaleDateString('en-GB', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              timeZone: 'Asia/Karachi',
            })}
          </p>
        </div>
        <div className="flex gap-2">
          <Button size="small" onClick={download}>
            <LuFileDown size={15} />
            Download summary
          </Button>
          <Button size="small" href={`/contact?order=${o.id}`}>
            <LuHeadphones size={15} />
            Get help
          </Button>
        </div>
      </div>
      <div className="grid xl:grid-cols-[1.45fr_1fr] gap-5 items-start">
        <div className="space-y-5">
          <section className="soft-panel p-4">
            <h3 className="text-xl! mb-6!">
              Order items (
              {o.lines.reduce(
                (n, l) => n + l.quantity * (l.kind === 'bundle' ? l.productIds.length : 1),
                0,
              )}{' '}
              products)
            </h3>
            <div className="space-y-4">
              {o.lines.map((l) =>
                l.kind === 'bundle' ? (
                  <BundleCartItem
                    key={l.id}
                    line={l}
                    readOnly
                    products={o.lineProducts?.[l.id] || o.products}
                  />
                ) : (
                  <SingleCartItem
                    key={l.id}
                    line={l}
                    readOnly
                    products={o.lineProducts?.[l.id] || o.products}
                    orderDiscount={
                      o.details?.find((d) => d.id === l.id)
                        ? { ...o.details.find((d) => d.id === l.id)!, code: o.couponCode }
                        : undefined
                    }
                  />
                ),
              )}
            </div>
          </section>
          <div className="soft-panel p-5">
            <div className="flex justify-between">
              <h3 className="text-xl! flex gap-2">
                <LuMapPin className="gold-text" size={22} />
                Delivery address
              </h3>
              <Button href="/account/addresses" variant="ghost" size="small">
                <LuPencil size={13} />
                Manage
              </Button>
            </div>
            <span className="pill tinted mt-4">{o.address.label}</span>
            <b className="text-xs block mt-3">{o.address.name}</b>
            <p className="muted text-xs">
              {o.address.street}
              <br />
              {o.address.city}, {o.address.province}, Pakistan
              <br />
              {o.address.phone}
            </p>
          </div>
          <section className="soft-panel p-5">
            <h3 className="text-xl!">Order summary</h3>
            <div className="summary-row">
              <span>Products subtotal</span>
              <strong>{money(o.subtotal)}</strong>
            </div>
            <div className="summary-row gold-text">
              <span>Bundle savings</span>
              <b>− {money(o.bundleSavings)}</b>
            </div>
            {o.couponSavings > 0 && (
              <div className="summary-row gold-text">
                <span>
                  Coupon {o.couponCode}
                  {o.couponPercent ? ` (${o.couponPercent}%)` : ''}
                </span>
                <b>− {money(o.couponSavings)}</b>
              </div>
            )}
            <div className="summary-row">
              <span>Delivery</span>
              <strong>{money(o.delivery)}</strong>
            </div>
            <div className="summary-total">
              <b>Grand total</b>
              <strong>{money(o.total)}</strong>
            </div>
            <p className="muted text-[10px]">
              Payment: {o.payment === 'Stripe' ? 'Online payment' : 'Cash on delivery'} ·{' '}
              {o.paymentDetails?.status}
            </p>
          </section>
          {['Order placed', 'Confirmed'].includes(o.status) &&
            o.paymentDetails?.status !== 'paid' && (
              <Button disabled={loading} onClick={() => setCancel(true)} size="small">
                Cancel this order
              </Button>
            )}
        </div>
        <div className="space-y-5">
          {o.phase === 'pending' ? (
            <section className="soft-panel p-5">
              <h3>Payment pending</h3>
              <p className="muted text-xs">
                Complete payment or cancel this order to release your cart.
              </p>
              {clientSecret ? (
                <StripePayment clientSecret={clientSecret} orderId={o.id} />
              ) : (
                <Button
                  disabled={loading}
                  onClick={async () => {
                    const result = await dispatch(ResumeOrderPayment(o.id));
                    if (result?.clientSecret) setClientSecret(result.clientSecret);
                  }}
                >
                  Resume payment
                </Button>
              )}
            </section>
          ) : (
            <ShipmentTimeline order={o} />
          )}
          <section className="soft-panel p-5">
            <div className="flex gap-3">
              <span className="icon-button gold-text">
                <LuHeadphones size={24} />
              </span>
              <div>
                <h3 className="text-lg!">Questions about this order?</h3>
                <p className="muted text-xs">
                  We can help with your product choices and order questions.
                </p>
              </div>
            </div>
            <Button href={`/contact?order=${o.id}`} className="w-full mt-5">
              Contact support <LuArrowRight size={16} />
            </Button>
          </section>
        </div>
      </div>
      <Overlay open={cancel} onClose={() => setCancel(false)} title="Cancel this order?">
        <p className="muted text-sm">Your order will be marked as cancelled in My orders.</p>
        <div className="flex gap-3 justify-end">
          <Button onClick={() => setCancel(false)}>Keep order</Button>
          <Button
            variant="gold"
            onClick={() => {
              dispatch(CancelOrder(o.id));
              setCancel(false);
            }}
          >
            Cancel order
          </Button>
        </div>
      </Overlay>
    </>
  );
}
