'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  LuMapPin,
  LuCreditCard,
  LuTruck,
  LuShoppingBag,
  LuArrowRight,
  LuCheck,
} from 'react-icons/lu';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { SubmitCheckout, GetAddresses, ResumeOrderPayment } from '@/redux/actions/orderActions';
import { GetCart } from '@/redux/actions/cartActions';
import { toMinor } from '@/lib/money';
import StripePayment from './StripePayment';
import { money } from '@/lib/money';
import type { Address } from '@/types';
import OrderSummary from '../cart/OrderSummary';
import Button from '../ui/Button';
const provinces = [
  'Punjab',
  'Sindh',
  'Khyber Pakhtunkhwa',
  'Balochistan',
  'Islamabad',
  'Gilgit-Baltistan',
  'Azad Kashmir',
];
export default function CheckoutForm({ onOrderCreated }: { onOrderCreated: (id: string) => void }) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const addresses = useAppSelector((s) => s.account.addresses);
  const user = useAppSelector((s) => s.auth.profile);
  const summary = useAppSelector((s) => s.auth.user);
  const loading = useAppSelector((s) => s.account.checkoutLoading);
  const error = useAppSelector((s) => s.account.error);
  const [validationError, setValidationError] = useState('');
  const submitting = useRef(false);
  const paymentPanel = useRef<HTMLDivElement>(null);
  const [addressId, setAddressId] = useState('new');
  const [delivery, setDelivery] = useState(250);
  const [payment, setPayment] = useState<'Cash on delivery' | 'Stripe'>('Cash on delivery');
  const [save, setSave] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const cart = useAppSelector((state) => state.cart);
  const requestKey = useRef<string>('');
  const [clientSecret, setClientSecret] = useState('');
  const [pendingOrder, setPendingOrder] = useState('');
  useEffect(() => {
    void dispatch(GetAddresses());
  }, [dispatch]);
  const receipt = useAppSelector((s) => s.account.orders.find((o) => o.id === pendingOrder));
  const selected = addresses.find((a) => a.id === addressId);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!agreed || submitting.current || clientSecret) return;
    setValidationError('');
    submitting.current = true;
    try {
      const fd = new FormData(e.currentTarget);
      const address: Address = {
        id: selected?.id || '',
        label: selected?.label || 'Home',
        name: String(fd.get('name')),
        phone: String(fd.get('phone')),
        street: String(fd.get('street')),
        city: String(fd.get('city')),
        province: String(fd.get('province')),
        postcode: String(fd.get('postcode') ?? ''),
        isDefault: false,
      };
      if (!requestKey.current) requestKey.current = crypto.randomUUID();
      const result = await dispatch(
        SubmitCheckout({
          checkoutKey: requestKey.current,
          cartVersion: cart.version,
          expectedTotal: toMinor(cart.summary.total + delivery),
          address,
          saveAddress: save,
          shipping: delivery === 450 ? 'express' : delivery === 0 ? 'collection' : 'standard',
          payment,
          agreed: true,
        }),
      );
      if (result) onOrderCreated(result.order.id);
      if (result?.clientSecret) {
        setPendingOrder(result.order.id);
        setClientSecret(result.clientSecret);
      } else if (result) router.push('/checkout/success?order=' + result.order.id);

      if (result) {
        void dispatch(GetCart());
        void dispatch(GetAddresses());
      }
    } finally {
      submitting.current = false;
    }
  }
  async function resumePayment() {
    if (!cart.checkoutOrder || submitting.current) return;
    submitting.current = true;
    try {
      const result = await dispatch(ResumeOrderPayment(cart.checkoutOrder));
      if (!result) return;
      onOrderCreated(result.order.id);
      setPayment('Stripe');
      setPendingOrder(result.order.id);
      if (result.clientSecret) setClientSecret(result.clientSecret);
      else router.push('/checkout/success?order=' + result.order.id);
    } finally {
      submitting.current = false;
    }
  }
  useEffect(() => {
    if (clientSecret) paymentPanel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [clientSecret]);
  const checkoutControls = (
    <>
      {(validationError || error) && (
        <p role="alert" className="text-sm text-red-700 my-3">
          {validationError || error}
        </p>
      )}
      {cart.checkoutOrder && !clientSecret && (
        <Button onClick={resumePayment}>Resume secure payment</Button>
      )}
      {loading && (
        <p role="status" className="text-xs my-3">
          Preparing secure checkout…
        </p>
      )}
      <label className="flex items-start gap-2 text-[11px] mt-5">
        <input
          type="checkbox"
          required
          className="checkbox mt-0.5"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
        />
        <span>
          I have checked my order and agree to the{' '}
          <a
            className="gold-text underline"
            href="/terms"
            target="_blank"
            rel="noopener noreferrer"
          >
            terms
          </a>
          .
        </span>
      </label>
      {!agreed && !clientSecret && (
        <p className="muted text-xs mt-3">Accept the terms, then continue to payment.</p>
      )}
      <Button
        type="submit"
        variant="gold"
        className="w-full my-4"
        disabled={loading || !!clientSecret || !!cart.checkoutOrder}
      >
        <LuShoppingBag size={20} />
        {loading
          ? 'Preparing order…'
          : payment === 'Stripe'
            ? 'Continue to secure payment'
            : 'Place order'}
        <LuArrowRight />
      </Button>
    </>
  );
  return (
    <form
      onInvalidCapture={() =>
        setValidationError('Complete the required address fields and accept the terms to continue.')
      }
      onSubmit={submit}
      className="grid lg:grid-cols-[1.8fr_1fr] gap-6 items-start"
    >
      <div className="space-y-5">
        <fieldset
          disabled={loading || !!clientSecret || !!cart.checkoutOrder}
          className="space-y-5"
        >
          <section className="soft-panel p-5 sm:p-7">
            <h3 className="flex gap-3 items-center">
              <LuMapPin className="gold-text" size={23} />
              Where should it go?
            </h3>
            <p className="muted text-xs mt-2! mb-5!">Your details, carefully delivered.</p>
            {addresses.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-5">
                <button
                  type="button"
                  className={`pill ${addressId === 'new' ? 'selected' : ''}`}
                  onClick={() => setAddressId('new')}
                >
                  New address
                </button>
                {addresses.map((a) => (
                  <button
                    type="button"
                    className={`pill ${addressId === a.id ? 'selected' : ''}`}
                    key={a.id}
                    onClick={() => setAddressId(a.id)}
                  >
                    {a.label} · {a.city}
                  </button>
                ))}
              </div>
            )}
            <div key={addressId} className="grid sm:grid-cols-2 gap-4">
              {[
                {
                  name: 'name',
                  label: 'Full name',
                  value: selected?.name ?? user?.name ?? summary?.name,
                  type: 'text',
                },
                {
                  name: 'email',
                  label: 'Email address',
                  value: user?.email ?? summary?.email,
                  type: 'email',
                },
                {
                  name: 'phone',
                  label: 'Phone number',
                  value: selected?.phone ?? user?.phone,
                  type: 'tel',
                },
                { name: 'city', label: 'City', value: selected?.city ?? user?.city, type: 'text' },
              ].map((f) => (
                <div key={f.name}>
                  <label className="field-label" htmlFor={`checkout-${f.name}`}>
                    {f.label}
                  </label>
                  <input
                    className="field"
                    id={`checkout-${f.name}`}
                    name={f.name}
                    type={f.type}
                    defaultValue={f.value}
                    readOnly={f.name === 'email'}
                    required
                    maxLength={100}
                  />
                </div>
              ))}
              <div className="sm:col-span-2">
                <label className="field-label" htmlFor="checkout-street">
                  Street address
                </label>
                <input
                  className="field"
                  id="checkout-street"
                  name="street"
                  defaultValue={selected?.street || ''}
                  placeholder="House, street, area"
                  required
                  maxLength={200}
                />
              </div>
              <div>
                <label className="field-label" htmlFor="checkout-province">
                  Province
                </label>
                <select
                  className="field"
                  id="checkout-province"
                  name="province"
                  defaultValue={selected?.province ?? user?.province ?? 'Punjab'}
                  required
                >
                  {provinces.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="field-label" htmlFor="checkout-postcode">
                  Postal code (optional)
                </label>
                <input
                  className="field"
                  id="checkout-postcode"
                  name="postcode"
                  defaultValue={selected?.postcode || ''}
                  inputMode="numeric"
                  maxLength={8}
                />
              </div>
              <label className="flex items-center gap-2 text-xs sm:col-span-2">
                <input
                  type="checkbox"
                  className="checkbox"
                  checked={save}
                  onChange={(e) => setSave(e.target.checked)}
                />
                Save this address for next time
              </label>
            </div>
          </section>
          <section className="soft-panel p-5 sm:p-7">
            <h3 className="flex gap-3 items-center">
              <LuTruck className="gold-text" size={23} />
              Delivery, your way.
            </h3>
            <div className="grid sm:grid-cols-3 gap-3 mt-5">
              {[
                { name: 'Standard', price: 250, text: 'A considered everyday option' },
                { name: 'Express', price: 450, text: 'Choose a faster delivery option' },
                { name: 'Collection', price: 0, text: 'Collect your essentials' },
              ].map((d) => (
                <label
                  key={d.name}
                  className={`soft-panel p-4 cursor-pointer ${delivery === d.price ? 'gold-panel' : ''}`}
                >
                  <div className="flex justify-between items-center gap-2">
                    <b className="text-xs">{d.name}</b>
                    <input
                      className="checkbox"
                      type="radio"
                      name="delivery"
                      value={d.price}
                      checked={delivery === d.price}
                      onChange={() => setDelivery(d.price)}
                    />
                  </div>
                  <p className="muted text-[10px]">{d.text}</p>
                  <b className="gold-text text-sm mt-3 block">
                    {d.price ? money(d.price) : 'Free'}
                  </b>
                </label>
              ))}
            </div>
          </section>
          <section className="soft-panel p-5 sm:p-7">
            <h3 className="flex gap-3 items-center">
              <LuCreditCard className="gold-text" size={23} />
              Payment preference
            </h3>
            <div className="space-y-3 mt-5">
              {(['Cash on delivery', 'Stripe'] as const).map((method) => (
                <label
                  key={method}
                  className={`soft-panel p-4 flex justify-between items-center cursor-pointer ${payment === method ? 'gold-panel' : ''}`}
                >
                  <span className="flex gap-3 items-center">
                    <LuCreditCard size={20} className="gold-text" />
                    <b className="text-xs">{method}</b>
                  </span>
                  <input
                    type="radio"
                    className="checkbox"
                    name="payment"
                    value={method}
                    checked={payment === method}
                    onChange={() => setPayment(method)}
                  />
                </label>
              ))}
            </div>
          </section>
        </fieldset>
        {payment === 'Stripe' && (
          <div
            ref={paymentPanel}
            className="mt-5 rounded-xl border p-4 scroll-mt-24"
            aria-live="polite"
          >
            <p className="text-sm">Stripe test payment</p>
            {clientSecret ? (
              <>
                <StripePayment clientSecret={clientSecret} orderId={pendingOrder} />
                <Button href={'/account/orders/' + pendingOrder}>
                  Resume later or cancel order
                </Button>
              </>
            ) : (
              <p className="text-xs muted">
                Review your address above, accept the terms here, then continue. The secure card
                form will open in this box.
              </p>
            )}
            {checkoutControls}
          </div>
        )}
      </div>
      <OrderSummary delivery={delivery} checkout receipt={receipt}>
        {payment === 'Cash on delivery' && checkoutControls}
        <p className="muted text-[10px] text-center flex justify-center items-center gap-2">
          <LuCheck size={13} />
          Your bundle savings stay with your order.
        </p>
      </OrderSummary>
    </form>
  );
}
