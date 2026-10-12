'use client';
import { useState } from 'react';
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
import { PlaceOrder } from '@/redux/actions/accountActions';
import { money } from '@/lib/money';
import type { Address, Order } from '@/types';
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
export default function CheckoutForm() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const addresses = useAppSelector((s) => s.account.addresses);
  const user = useAppSelector((s) => s.auth.user);
  const loading = useAppSelector((s) => s.account.loading);
  const [addressId, setAddressId] = useState('new');
  const [delivery, setDelivery] = useState(250);
  const [payment, setPayment] = useState<Order['payment']>('Cash on delivery');
  const [save, setSave] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const selected = addresses.find((a) => a.id === addressId);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!agreed) return;
    const fd = new FormData(e.currentTarget);
    const address: Address = selected ?? {
      id: '',
      label: 'Home',
      name: String(fd.get('name')),
      phone: String(fd.get('phone')),
      street: String(fd.get('street')),
      city: String(fd.get('city')),
      province: String(fd.get('province')),
      postcode: String(fd.get('postcode') ?? ''),
      isDefault: false,
    };
    const id = await dispatch(PlaceOrder(address, payment, delivery, save));
    if (id) router.push(`/checkout/success?order=${encodeURIComponent(id)}`);
  }
  return (
    <form onSubmit={submit} className="grid lg:grid-cols-[1.8fr_1fr] gap-6 items-start">
      <div className="space-y-5">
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
          {selected ? (
            <div className="soft-panel gold-panel p-5 text-xs">
              <b>{selected.name}</b>
              <p className="muted mt-2">
                {selected.street}
                <br />
                {selected.city}, {selected.province}
                <br />
                {selected.phone}
              </p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {[
                { name: 'name', label: 'Full name', value: user?.name, type: 'text' },
                { name: 'email', label: 'Email address', value: user?.email, type: 'email' },
                { name: 'phone', label: 'Phone number', value: user?.phone, type: 'tel' },
                { name: 'city', label: 'City', value: user?.city, type: 'text' },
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
                  defaultValue={user?.province ?? 'Punjab'}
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
          )}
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
                <p className="muted text-[10px] mt-2">{d.text}</p>
                <b className="gold-text text-sm mt-3 block">{d.price ? money(d.price) : 'Free'}</b>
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
            {(['Cash on delivery', 'Bank transfer'] as const).map((method) => (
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
          <p className="muted text-[10px] mt-3">
            This storefront stores your selected preference. No online payment is collected.
          </p>
        </section>
      </div>
      <OrderSummary delivery={delivery} checkout>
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
        <Button type="submit" variant="gold" className="w-full my-4" disabled={loading || !agreed}>
          <LuShoppingBag size={20} />
          {loading ? 'Placing your order…' : 'Place order'}
          <LuArrowRight />
        </Button>
        <p className="muted text-[10px] text-center mt-3 flex justify-center items-center gap-2">
          <LuCheck size={13} />
          Your bundle savings stay with your order.
        </p>
      </OrderSummary>
    </form>
  );
}
