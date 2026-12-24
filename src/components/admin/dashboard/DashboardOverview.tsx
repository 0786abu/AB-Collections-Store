'use client';
import { useEffect } from 'react';
import { GetDashboard } from '@/redux/admin/actions/dashboardActions';
import { useAdminDispatch } from '@/redux/admin/hooks';

import { LuShoppingCart, LuWallet, LuClipboardList, LuPackage, LuArrowRight } from 'react-icons/lu';
import Link from 'next/link';
import { useAdminSelector } from '@/redux/admin/hooks';
import { money } from '../lib/utils';
import PageHeader from '../ui/PageHeader';
import Button from '../ui/Button';
import StatCard from '../ui/StatCard';
import Panel, { panelTitle } from '../ui/Panel';
import { Badge } from '../ui/Badge';
import ProductThumb from '../ui/ProductThumb';
import OrderTable from '../orders/OrderTable';
import SalesActivity from './SalesActivity';

export default function DashboardOverview() {
  const dispatch = useAdminDispatch();
  const { data, loading, error } = useAdminSelector((s) => s.dashboard);
  useEffect(() => {
    void dispatch(GetDashboard());
  }, [dispatch]);
  if (loading || !data)
    return (
      <Panel>
        <p role={error ? 'alert' : 'status'}>{error || 'Loading dashboard…'}</p>
        {error && <Button onClick={() => dispatch(GetDashboard())}>Try again</Button>}
      </Panel>
    );
  const { stats, sales, orders } = data;
  const low = stats.lowStock;
  const paid = stats.paymentsReceived;
  const tops = data.products.map((p) => ({ p }));
  return (
    <>
      <PageHeader
        title="Your store, at a glance."
        subtitle="A considered view of your everyday operations."
        section="Overview"
        actions={
          <Button href="/admin/orders" variant="gold">
            View orders <LuArrowRight size={15} />
          </Button>
        }
      />
      <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          label="Orders"
          value={stats.totalOrders}
          icon={LuShoppingCart}
          caption="All orders in this workspace"
          href="/admin/orders"
        />
        <StatCard
          label="Received payments"
          value={money(paid)}
          icon={LuWallet}
          caption="Collected and verified payments"
          href="/admin/payments"
        />
        <StatCard
          label="Active orders"
          value={stats.activeOrders}
          icon={LuClipboardList}
          caption="From confirmation to delivery"
          href="/admin/orders"
        />
        <StatCard
          label="Low stock"
          value={low}
          icon={LuPackage}
          caption="Published products needing attention"
          href="/admin/inventory"
        />
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Items in cart" value={stats.cartItems} icon={LuShoppingCart} />
        <StatCard label="Items in wishlist" value={stats.wishlistItems} icon={LuPackage} />
        <StatCard
          label="Total products"
          value={stats.totalProducts}
          icon={LuPackage}
          href="/admin/products"
        />
        <StatCard
          label="Active coupons"
          value={stats.activeCoupons}
          icon={LuWallet}
          href="/admin/coupons"
        />
      </div>
      <div className="mb-5 grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <SalesActivity data={sales} />
        <Panel>
          <h2 className={panelTitle}>Needs attention</h2>
          <div className="mt-4 space-y-3">
            {[
              {
                title: 'Low-stock products',
                count: low,
                href: '/admin/inventory',
                icon: LuPackage,
              },
              {
                title: 'Active orders',
                count: stats.activeOrders,
                href: '/admin/orders',
                icon: LuShoppingCart,
              },
            ].map((a) => (
              <Link
                key={a.title}
                href={a.href}
                className="flex items-center gap-3 rounded-2xl border border-[#eee7db] p-3.5 hover:bg-[#fcf8ef]"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#fcf3e2] text-[#a97a31]">
                  <a.icon size={20} />
                </span>
                <span className="min-w-0 flex-1 text-[12px] font-medium">{a.title}</span>
                <Badge>{a.count}</Badge>
                <LuArrowRight size={13} className="text-[#a38863]" />
              </Link>
            ))}
          </div>
        </Panel>
      </div>
      <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel className="p-4! sm:p-5!">
          <div className="mb-4 flex flex-wrap justify-between gap-3">
            <h2 className={panelTitle}>Recent orders</h2>
            <Link href="/admin/orders" className="text-[10px] text-[#a47732]">
              View all orders →
            </Link>
          </div>
          {orders.length ? (
            <OrderTable orders={orders} compact />
          ) : (
            <p className="py-8 text-center text-sm text-[#978a75]">No recent orders</p>
          )}
        </Panel>
        <Panel>
          <div className="flex justify-between gap-2">
            <h2 className={panelTitle}>Top products</h2>
            <Link href="/admin/products" className="text-[10px] text-[#a47732]">
              View all →
            </Link>
          </div>
          <div className="mt-4 divide-y divide-[#eee7dc]">
            {tops.map(({ p }, i) => (
              <Link
                key={p.id}
                href={`/admin/products/${p.id}`}
                className="flex items-center gap-3 py-4"
              >
                <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-[#bf9654] text-[10px] text-white">
                  {i + 1}
                </span>
                <ProductThumb src={p.images[0]} name={p.name} />
                <div className="min-w-0 flex-1">
                  <b className="line-clamp-2 block text-[11px] leading-5">{p.name}</b>
                  <span className="text-[9px] text-[#9a9385]">Recently added</span>
                </div>
                <b className="text-[11px]">{money(p.price)}</b>
              </Link>
            ))}
          </div>
        </Panel>
      </div>
    </>
  );
}
