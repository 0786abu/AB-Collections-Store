'use client';
import { GetAdminOrders } from '@/redux/admin/actions/orderActions';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { LuShoppingCart, LuCheck, LuPackage, LuTruck, LuPrinter } from 'react-icons/lu';
import { useAdminDispatch, useAdminSelector } from '@/redux/admin/hooks';
import PageHeader from '../ui/PageHeader';
import StatCard from '../ui/StatCard';
import Panel from '../ui/Panel';
import Tabs from '../ui/Tabs';
import { Field, Select } from '../ui/Fields';
import Button from '../ui/Button';
import Pagination from '../ui/Pagination';
import OrderTable from './OrderTable';
import OrderPrintView from './OrderPrintView';
const tabs = [
  'All orders',
  'Order placed',
  'Confirmed',
  'Packed',
  'In transit',
  'Delivered',
  'Cancelled',
] as const;
export default function OrdersPage() {
  const dispatch = useAdminDispatch();
  useEffect(() => {
    void dispatch(GetAdminOrders());
  }, [dispatch]);
  const orders = useAdminSelector((s) => s.admin.orders);
  const pending = useAdminSelector((s) => s.admin.pending.orders);
  const error = useAdminSelector((s) => s.admin.error);
  const customerId = useSearchParams().get('customer');
  const [tab, setTab] = useState<(typeof tabs)[number]>('All orders');
  const [query, setQuery] = useState('');
  const [method, setMethod] = useState('All');
  const [range, setRange] = useState('All');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [print, setPrint] = useState(false);
  const latest = Math.max(...orders.map((o) => new Date(o.placedAt).getTime()));
  const rows = orders.filter(
    (o) =>
      (!customerId || o.customerId === customerId) &&
      (tab === 'All orders' || o.status === tab) &&
      (method === 'All' || o.payment === method) &&
      (range === 'All' || latest - new Date(o.placedAt).getTime() <= Number(range) * 86400000) &&
      `${o.id} ${o.address.name} ${o.address.phone}`.toLowerCase().includes(query.toLowerCase()),
  );
  const size = 8;
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / size)));
  return (
    <>
      <PageHeader
        title="From order to everyday."
        subtitle="Keep every purchase moving."
        section="Orders"
        actions={
          <>
            <Button disabled={!selected.length} onClick={() => setPrint(true)}>
              <LuPrinter size={15} />
              Print selected
            </Button>
            <Button
              variant="gold"
              onClick={() => {
                setTab('Order placed');
                setPage(1);
              }}
            >
              View new orders
            </Button>
          </>
        }
      />
      {pending && <p role="status">Loading orders…</p>}
      {error && <p role="alert">{error}</p>}
      <div className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          { label: 'New orders', status: 'Order placed', icon: LuShoppingCart },
          { label: 'Confirmed', status: 'Confirmed', icon: LuCheck },
          { label: 'Packed', status: 'Packed', icon: LuPackage },
          { label: 'In transit', status: 'In transit', icon: LuTruck },
        ].map((s) => (
          <StatCard
            key={s.label}
            label={s.label}
            value={orders.filter((o) => o.status === s.status).length}
            icon={s.icon}
          />
        ))}
      </div>
      <Tabs
        items={tabs}
        value={tab}
        onChange={(value) => {
          setTab(value);
          setPage(1);
        }}
      />
      <div className="my-4 grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_160px_180px]">
        <Field
          aria-label="Search orders"
          placeholder="Search order number, customer or phone..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
        />
        <Select
          aria-label="Order date range"
          value={range}
          onChange={(e) => {
            setRange(e.target.value);
            setPage(1);
          }}
        >
          <option value="All">All dates</option>
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
        </Select>
        <Select
          aria-label="Payment method"
          value={method}
          onChange={(e) => {
            setMethod(e.target.value);
            setPage(1);
          }}
        >
          <option>All</option>
          <option>Cash on delivery</option>
          <option>Stripe</option>
        </Select>
      </div>
      <Panel className="p-3! sm:p-4!">
        <OrderTable
          orders={rows.slice((current - 1) * size, current * size)}
          selected={selected}
          onSelect={(id) =>
            setSelected((ids) => (ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id]))
          }
        />
        {selected.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <span className="text-[11px] text-[#a0793d]">{selected.length} orders selected</span>
            <Button small onClick={() => setSelected([])}>
              Clear selection
            </Button>
          </div>
        )}
        <Pagination count={rows.length} page={current} size={size} onChange={setPage} />
      </Panel>
      <OrderPrintView
        orders={orders.filter((o) => selected.includes(o.id))}
        open={print}
        onClose={() => setPrint(false)}
      />
    </>
  );
}
