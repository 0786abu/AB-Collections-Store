'use client';
import { GetOrders } from '@/redux/actions/orderActions';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LuSearch, LuCircleHelp, LuArrowRight } from 'react-icons/lu';
import type { Order } from '@/types';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { AddToCart } from '@/redux/actions/cartActions';
import { StartBundle, AddBundleToCart } from '@/redux/actions/bundleActions';
import { setCartDrawer } from '@/redux/slices/uiSlice';
import OrderCard from './OrderCard';
import Breadcrumbs from '../ui/Breadcrumbs';
import Button from '../ui/Button';

export default function OrdersView({ initialStatus = 'All orders' }: { initialStatus?: string }) {
  const dispatch = useAppDispatch();
  useEffect(() => {
    void dispatch(GetOrders());
  }, [dispatch]);
  const router = useRouter();
  const orders = useAppSelector((s) => s.account.orders);
  const loading = useAppSelector((s) => s.account.loading);
  const error = useAppSelector((s) => s.account.error);
  const [tab, setTab] = useState(initialStatus);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('newest');
  const filtered = useMemo(
    () =>
      orders
        .filter(
          (o) =>
            (tab === 'All orders' || tab === 'Active'
              ? tab === 'All orders' || !['Delivered', 'Cancelled'].includes(o.status)
              : o.status === tab) && o.id.toLowerCase().includes(query.toLowerCase()),
        )
        .sort((a, b) =>
          sort === 'newest'
            ? b.placedAt.localeCompare(a.placedAt)
            : a.placedAt.localeCompare(b.placedAt),
        ),
    [orders, tab, query, sort],
  );
  async function again(order: Order) {
    for (const line of order.lines) {
      if (line.kind === 'bundle') {
        dispatch(StartBundle(line.productIds));
        await dispatch(AddBundleToCart(line.quantity));
      } else await dispatch(AddToCart(line.productId, line.quantity));
    }
    dispatch(setCartDrawer(true));
  }
  return (
    <>
      <Breadcrumbs items={[{ label: 'Account', href: '/account' }, { label: 'My orders' }]} />
      <div className="page-heading">
        <h1 className="text-[38px]!">My orders.</h1>
        <p>Follow deliveries and revisit your purchases.</p>
      </div>
      <div className="flex flex-wrap justify-between gap-3 items-center mb-5">
        <div className="flex gap-2 overflow-auto">
          {['All orders', 'In transit', 'Delivered', 'Cancelled'].map((t) => (
            <button
              key={t}
              className={`pill ${t === tab ? 'selected' : ''}`}
              onClick={() => setTab(t)}
            >
              {t} (
              {t === 'All orders' ? orders.length : orders.filter((o) => o.status === t).length})
            </button>
          ))}
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <div className="relative flex-1">
            <LuSearch className="absolute top-3 left-3 muted" size={15} />
            <input
              aria-label="Search order number"
              className="field min-h-9! text-xs! pl-9! sm:w-[180px]!"
              placeholder="Search order number"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <select
            className="field min-h-9! text-[10px]! w-[110px]!"
            aria-label="Order sort"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>
      </div>
      {loading && <p role="status">Loading orders…</p>}
      {error && <p role="alert">{error}</p>}
      <div className="space-y-4">
        {filtered.map((o) => (
          <OrderCard key={o.id} order={o} onBuyAgain={() => again(o)} />
        ))}
      </div>
      {!filtered.length && (
        <div className="soft-panel text-center p-12">
          <h3>No orders here yet.</h3>
          <p className="muted text-xs my-4!">A new everyday essential is just a browse away.</p>
          <Button variant="gold" onClick={() => router.push('/shop')}>
            Explore the shop
          </Button>
        </div>
      )}
      <div className="soft-panel p-5 mt-6 flex items-center gap-4">
        <LuCircleHelp size={24} className="gold-text" />
        <div className="flex-1">
          <h4 className="font-bold text-xs">Need help with an order?</h4>
          <p className="muted text-[10px]">
            Find answers to common questions or contact our support team.
          </p>
        </div>
        <Button href="/contact" size="small">
          Contact support <LuArrowRight size={13} />
        </Button>
      </div>
    </>
  );
}
