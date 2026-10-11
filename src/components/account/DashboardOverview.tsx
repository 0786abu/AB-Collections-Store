'use client';
import Link from 'next/link';
import { LuArrowRight } from 'react-icons/lu';
import { useAppSelector } from '@/redux/hooks';
import { sampleUser } from '@/data/account';
import OrderCard from './OrderCard';
import DashboardStats from './DashboardStats';
import AccountQuickActions from './AccountQuickActions';
import NextDelivery from './NextDelivery';
import DefaultAddress from './DefaultAddress';
import Breadcrumbs from '../ui/Breadcrumbs';
export default function DashboardOverview() {
  const { orders, addresses, wishlist } = useAppSelector((s) => s.account);
  const user = useAppSelector((s) => s.auth.user ?? s.auth.sampleuser) ?? sampleUser;
  const active = orders.filter((o) => !['Delivered', 'Cancelled'].includes(o.status));
  const address = addresses.find((a) => a.isDefault) ?? addresses[0];
  return (
    <>
      <Breadcrumbs items={[{ label: 'Account', href: '/account' }, { label: 'Overview' }]} />
      <div className="page-heading">
        <h1 className="text-[38px]!">Welcome back, {user.displayName}.</h1>
        <p>Your orders and essentials, all in one place.</p>
      </div>
      <DashboardStats orders={orders.length} active={active.length} saved={wishlist.length} />
      <div className="grid xl:grid-cols-[1.8fr_1fr] gap-5">
        <section>
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-xl!">Recent orders</h3>
            <Link href="/account/orders" className="text-link text-[10px]!">
              View all orders <LuArrowRight size={13} />
            </Link>
          </div>
          <div className="space-y-3">
            {orders.slice(0, 2).map((o) => (
              <OrderCard compact key={o.id} order={o} />
            ))}
          </div>
          <AccountQuickActions />
        </section>
        <aside className="space-y-4">
          {active[0] && <NextDelivery order={active[0]} />}
          <DefaultAddress address={address} />
        </aside>
      </div>
    </>
  );
}
