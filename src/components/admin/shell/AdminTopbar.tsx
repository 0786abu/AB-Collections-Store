'use client';
import { useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  LuSearch,
  LuBell,
  LuMenu,
  LuUserRound,
  LuArrowUpRight,
  LuPackage,
  LuClipboardList,
  LuUsers,
} from 'react-icons/lu';
import { useAdminSelector } from '@/redux/admin/hooks';
import { useAppSelector } from '@/redux/hooks';
import { availableStock, initials } from '../lib/utils';
import Modal from '../ui/Modal';
import { Field } from '../ui/Fields';
import ProductThumb from '../ui/ProductThumb';
import { Badge } from '../ui/Badge';
import EmptyState from '../ui/EmptyState';
import Button from '../ui/Button';
export default function AdminTopbar({ onMenu }: { onMenu: () => void }) {
  const pathname = usePathname();
  const state = useAdminSelector((s) => s.admin);
  const user = useAppSelector((state) => state.auth.user);
  const [search, setSearch] = useState(false);
  const [query, setQuery] = useState('');
  const [notifications, setNotifications] = useState(false);
  const low = state.products.filter(
    (p) => availableStock(state, p) <= p.lowStock && p.publication === 'Published',
  ).length;
  const orders = state.orders.filter((o) => o.status === 'Order placed').length;
  const q = query.trim().toLowerCase();
  const results = q
    ? [
        ...state.products
          .filter((p) => `${p.name} ${p.sku}`.toLowerCase().includes(q))
          .map((p) => ({
            id: p.id,
            label: p.name,
            text: 'Product',
            href: `/admin/products/${p.id}/edit`,
            image: p.images[0],
            icon: LuPackage,
          })),
        ...state.orders
          .filter((o) => `${o.id} ${o.address.name}`.toLowerCase().includes(q))
          .map((o) => ({
            id: o.id,
            label: o.id,
            text: o.address.name,
            href: `/admin/orders/${o.id}`,
            image: '',
            icon: LuClipboardList,
          })),
        ...state.customers
          .filter((c) => `${c.name} ${c.email}`.toLowerCase().includes(q))
          .map((c) => ({
            id: c.id,
            label: c.name,
            text: c.email,
            href: `/admin/customers/${c.id}`,
            image: '',
            icon: LuUsers,
          })),
      ].slice(0, 12)
    : [];
  return (
    <>
      <div className="mb-7 flex min-w-0 justify-between items-center gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onMenu}
            aria-label="Open admin navigation"
            className="grid size-10 shrink-0 place-items-center rounded-xl border border-[#eee6d9] bg-white text-[#a07839] lg:hidden"
          >
            <LuMenu size={20} />
          </button>
          <Button variant="gold" href="/">
            Home
          </Button>
          <button
            type="button"
            onClick={() => setSearch(true)}
            className="flex max-sm:hidden min-h-11 min-w-0 flex-1 items-center gap-3 rounded-full border border-[#eee9e2] bg-[#fbfaf7] px-4 text-left text-[#99978f] shadow-[inset_2px_2px_6px_#73664b05,0_2px_7px_#73664b03]"
          >
            <LuSearch className="shrink-0 text-[#65665e]" size={17} />
            <span className="truncate">Search products, orders, customers...</span>
          </button>
        </div>
        <div className="flex items-center gap-1">
          <span className="hidden shrink-0 rounded-full bg-[#f7f2e8] px-3 py-1.5 text-[10px] text-[#837154] sm:inline-flex">
            <span className="mr-2 text-[#b38b4d]">●</span>
            {pathname.startsWith('/admin/customers')
              ? 'Live customers'
              : pathname === '/admin/coupons'
                ? 'Live coupons'
                : pathname === '/admin/catalog'
                  ? 'Live catalog'
                  : pathname === '/admin/inventory'
                    ? 'Live inventory'
                    : pathname === '/admin/reports'
                      ? 'Live reports'
                      : 'Demo data'}
          </span>
          <button
            type="button"
            onClick={() => setNotifications(true)}
            aria-label="Open notifications"
            className="relative grid size-10 shrink-0 place-items-center rounded-full border border-[#eee9e1] bg-white text-[#6a675e]"
          >
            <LuBell size={19} />
            {state.profile.notifications && orders + low > 0 && (
              <span className="absolute right-2 top-1.5 size-1.5 rounded-full bg-[#b38b4d]" />
            )}
          </button>
          <Link
            href="/admin/profile"
            aria-label="Open admin profile"
            title={user?.name || 'Your profile'}
            className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-full border border-[#caaa70] bg-gradient-to-br from-[#d2ad67] to-[#a67a2f] text-[13px] font-medium text-white shadow-[2px_3px_8px_#9a733b18]"
          >
            {user?.avatar ? (
              <ProductThumb
                src={user.avatar}
                name={user.name}
                className="size-11 rounded-full border-0"
                cover
              />
            ) : (
              initials(user?.name || 'Admin')
            )}
          </Link>
        </div>
      </div>
      <Modal open={search} onClose={() => setSearch(false)} title="Find an essential">
        <Field
          label="Search products, orders or customers"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Name, SKU, order number or email"
          autoFocus
        />
        <div className="mt-4 max-h-[55dvh] space-y-2 overflow-auto">
          {results.map((r) => (
            <Link
              key={r.id}
              href={r.href}
              onClick={() => setSearch(false)}
              className="flex items-center gap-3 rounded-xl border border-[#eee8dd] p-3 hover:bg-[#fbf6ec]"
            >
              {r.image ? (
                <ProductThumb src={r.image} name={r.label} />
              ) : (
                <span className="grid size-11 place-items-center rounded-xl bg-[#f7f1e6] text-[#a37b3c]">
                  <r.icon size={20} />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <b className="block text-[12px]">{r.label}</b>
                <span className="text-[10px] text-[#91897b]">{r.text}</span>
              </div>
              <LuArrowUpRight className="text-[#a37b3c]" size={15} />
            </Link>
          ))}
          {!results.length && (
            <EmptyState
              title={q ? 'No matching results.' : 'Start with a name or order number.'}
              text="Search across your admin workspace."
            />
          )}
        </div>
      </Modal>
      <Modal open={notifications} onClose={() => setNotifications(false)} title="Needs attention">
        <div className="space-y-3">
          {[
            {
              label: 'New orders',
              count: orders,
              href: '/admin/orders',
              icon: LuClipboardList,
            },
            {
              label: 'Low-stock products',
              count: low,
              href: '/admin/inventory',
              icon: LuPackage,
            },
          ].map((n) => (
            <Link
              key={n.href}
              href={n.href}
              onClick={() => setNotifications(false)}
              className="flex items-center gap-3 rounded-2xl border border-[#ece4d6] p-4"
            >
              <n.icon size={21} className="text-[#a37b3c]" />
              <span className="flex-1 text-[12px]">{n.label}</span>
              <Badge>{n.count}</Badge>
              <LuArrowUpRight size={15} />
            </Link>
          ))}
        </div>
      </Modal>
    </>
  );
}
