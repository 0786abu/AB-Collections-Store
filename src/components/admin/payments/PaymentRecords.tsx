'use client';
import { useState } from 'react';
import { useAdminSelector } from '@/redux/admin/hooks';
import { date, money } from '../lib/utils';
import Panel, { panelTitle } from '../ui/Panel';
import { Field, Select } from '../ui/Fields';
import Button from '../ui/Button';
import { StatusBadge } from '../ui/Badge';
import Pagination from '../ui/Pagination';
import EmptyState from '../ui/EmptyState';
export default function PaymentRecords() {
  const state = useAdminSelector((s) => s.admin);
  const [query, setQuery] = useState('');
  const [method, setMethod] = useState('All');
  const [status, setStatus] = useState('All');
  const [page, setPage] = useState(1);
  const size = 7;
  const rows = state.orders.filter(
    (o) =>
      `${o.id} ${o.address.name}`.toLowerCase().includes(query.toLowerCase()) &&
      (method === 'All' || method === o.payment) &&
      (status === 'All' || status === o.paymentStatus),
  );
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / size)));
  return (
    <>
      <Panel>
        <h2 className={panelTitle}>Payment records</h2>
        <p className="text-xs muted">
          Stripe payments are verified automatically. COD is recorded as paid when delivered.
        </p>
        <div className="my-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_160px_170px]">
          <Field
            aria-label="Search payment records"
            placeholder="Search order or customer..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
          <Select
            aria-label="Payment method"
            value={method}
            onChange={(e) => {
              setMethod(e.target.value);
              setPage(1);
            }}
          >
            <option value="All">All methods</option>
            <option>Cash on delivery</option>
            <option>Stripe</option>
          </Select>
          <Select
            aria-label="Payment status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="All">All statuses</option>
            <option>Unpaid</option>
            <option>Awaiting collection</option>
            <option>Awaiting verification</option>
            <option>Paid</option>
          </Select>
        </div>
        <div className="min-w-0 overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-[11px]">
            <thead>
              <tr className="bg-[#faf9f6] text-[10px] text-[#938673]">
                {['Order', 'Customer', 'Method', 'Amount', 'Payment status', 'Action'].map(
                  (label) => (
                    <th key={label} className="px-2 py-3 font-medium">
                      {label}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {rows.slice((current - 1) * size, current * size).map((o) => (
                <tr key={o.id} className="border-b border-[#eee7dc]">
                  <td className="px-2 py-4">
                    <b className="block">{o.id}</b>
                    <span className="text-[9px] text-[#9e9587]">{date(o.placedAt)}</span>
                  </td>
                  <td className="px-2 py-4">{o.address.name}</td>
                  <td className="px-2 py-4 text-[10px]">{o.payment}</td>
                  <td className="whitespace-nowrap px-2 py-4">{money(o.total)}</td>
                  <td className="px-2 py-4">
                    <StatusBadge status={o.paymentStatus} />
                  </td>
                  <td className="px-2 py-4">
                    <Button small href={`/admin/orders/${o.id}`} variant="quiet">
                      View
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!rows.length && <EmptyState />}
        <Pagination count={rows.length} page={current} size={size} onChange={setPage} />
      </Panel>
    </>
  );
}
