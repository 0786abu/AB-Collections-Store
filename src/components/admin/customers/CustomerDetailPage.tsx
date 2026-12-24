'use client';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LuArrowLeft, LuArrowUpRight, LuMail, LuPhone } from 'react-icons/lu';
import { useAdminDispatch, useAdminSelector } from '@/redux/admin/hooks';
import {
  DeleteCustomer,
  GetCustomerDetail,
  SetCustomerActive,
} from '@/redux/admin/actions/customerActions';
import { date, initials, money } from '../lib/utils';
import PageHeader from '../ui/PageHeader';
import Panel, { panelTitle } from '../ui/Panel';
import Button from '../ui/Button';
import { StatusBadge } from '../ui/Badge';
import { Toggle } from '../ui/Fields';
import Pagination from '../ui/Pagination';
import Modal from '../ui/Modal';
import EmptyState from '../ui/EmptyState';

export default function CustomerDetailPage({ id }: { id: string }) {
  const dispatch = useAdminDispatch();
  const router = useRouter();
  const state = useAdminSelector((s) => s.admin);
  const detail = state.customerDetail?.customer.id === id ? state.customerDetail : null;
  const [page, setPage] = useState(1);
  const [loaded, setLoaded] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [photoError, setPhotoError] = useState(false);
  const loading = state.pending['customer-detail'];
  const pending = state.pending['customer-' + id];
  useEffect(() => {
    let cancelled = false;
    setLoaded(false);
    void dispatch(GetCustomerDetail(id, page)).then(() => {
      if (!cancelled) setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [id, page, dispatch]);
  useEffect(() => {
    setPhotoError(false);
  }, [id, detail?.customer.avatar]);
  async function handleDelete() {
    if (await dispatch(DeleteCustomer(id))) router.replace('/admin/customers');
  }
  if (!detail && !loaded)
    return (
      <div role="status" aria-label="Loading customer details" className="space-y-5">
        <div className="h-12 w-60 animate-pulse rounded-xl bg-[#f4f0e8]" />
        <div className="h-60 animate-pulse rounded-[22px] bg-[#f8f5ee]" />
        <div className="h-72 animate-pulse rounded-[22px] bg-[#faf8f4]" />
      </div>
    );
  if (!detail)
    return (
      <>
        <PageHeader
          title="Customer details"
          section="Customers"
          actions={<Button href="/admin/customers">Back to customers</Button>}
        />
        <EmptyState
          title="Customer unavailable."
          text={state.error || 'This customer could not be found.'}
        />
        <Button onClick={() => dispatch(GetCustomerDetail(id, page))}>Try again</Button>
      </>
    );
  const customer = detail.customer;
  const orders = detail.page === page ? detail.orders : [];
  return (
    <>
      <PageHeader
        title="Customer profile"
        subtitle="Account details and order history."
        section="Customers"
        actions={
          <Button href="/admin/customers" variant="quiet">
            <LuArrowLeft size={15} />
            Back to customers
          </Button>
        }
      />
      {state.error && (
        <p role="alert" className="mb-4 text-sm text-red-700">
          {state.error}
        </p>
      )}
      <div className="space-y-5">
        <Panel>
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
            <div className="flex min-w-0 items-center gap-4">
              <div className="grid size-[76px] shrink-0 place-items-center overflow-hidden rounded-[22px] border border-[#eee3d0] bg-[#f8efde] text-2xl font-semibold text-[#9e742f]">
                {customer.avatar && !photoError ? (
                  <Image
                    src={customer.avatar}
                    alt={customer.name}
                    width={76}
                    height={76}
                    unoptimized
                    className="size-full object-cover"
                    onError={() => setPhotoError(true)}
                  />
                ) : (
                  initials(customer.name)
                )}
              </div>
              <div className="min-w-0">
                <h2 className="break-words text-[22px]! font-semibold! tracking-[-0.025em]! text-[#292c26]">
                  {customer.name}
                </h2>
                <p className="mt-1 flex min-w-0 items-center gap-2 text-xs text-[#777367]">
                  <LuMail size={14} className="shrink-0" />
                  <span className="break-all">{customer.email}</span>
                </p>
                <p className="mt-2 text-[11px] text-[#8b8274]">
                  {customer.avatar
                    ? photoError
                      ? 'Photo unavailable'
                      : 'Profile photo added'
                    : 'No photo added'}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <StatusBadge status={customer.active ? 'Active' : 'Inactive'} />
              <Toggle
                label="Account active"
                checked={customer.active}
                disabled={pending || loading}
                onChange={(active) => dispatch(SetCustomerActive(id, active))}
              />
            </div>
          </div>
          <dl className="mt-6 grid gap-5 rounded-[16px] border border-[#f0e9dd] bg-[#fcfaf6] p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-4">
            <div>
              <dt className="mb-2 flex items-center gap-2 text-[11px] text-[#81786b]">
                <LuPhone size={13} />
                Phone number
              </dt>
              <dd className="text-[13px] font-medium text-[#383b33]">
                {customer.phone || 'Not added'}
              </dd>
            </div>
            <div>
              <dt className="mb-2 text-[11px] text-[#81786b]">Customer since</dt>
              <dd className="text-[13px] font-medium text-[#383b33]">{date(customer.joinedAt)}</dd>
            </div>
            <div>
              <dt className="mb-1 text-[11px] text-[#81786b]">Total orders</dt>
              <dd className="text-[25px] font-semibold leading-8 tracking-tight text-[#30362e] tabular-nums">
                {detail.summary.totalOrders}
              </dd>
            </div>
            <div>
              <dt className="mb-1 text-[11px] text-[#81786b]">Total order value</dt>
              <dd className="break-words text-[25px] font-semibold leading-8 tracking-tight text-[#9d722b] tabular-nums">
                {money(detail.summary.orderValue)}
              </dd>
              <p className="mt-1 text-[10px] text-[#81786b]">
                Excludes cancelled and unconfirmed payments
              </p>
            </div>
          </dl>
        </Panel>
        <Panel>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <h2 className={panelTitle}>Order history</h2>
            <span className="text-xs text-[#8a8070]">{detail.summary.totalOrders} orders</span>
          </div>
          {loading && (
            <p role="status" className="mb-4 text-xs text-[#8a8070]">
              Loading orders…
            </p>
          )}
          {!orders.length && !loading ? (
            <EmptyState
              title="No orders yet."
              text="Orders placed by this customer will appear here."
            />
          ) : (
            <div className="relative w-full max-w-full overflow-x-auto">
              <table
                className="w-full min-w-[640px] text-left text-xs"
                aria-label="Customer order history"
              >
                <thead className="border-y border-[#efe9df] bg-[#faf8f4] text-[10px] uppercase tracking-[0.06em] text-[#817868]">
                  <tr>
                    {['Order', 'Placed', 'Payment', 'Status', 'Total', ''].map((label, index) => (
                      <th
                        scope="col"
                        key={index}
                        className={`px-3 py-3 font-medium ${label === 'Total' ? 'text-right' : ''}`}
                      >
                        {label || <span className="sr-only">View order</span>}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr
                      key={order.id}
                      className="border-b border-[#f0ebe2] last:border-0 hover:bg-[#fdfbf7]"
                    >
                      <td className="px-3 py-4">
                        <b title={order.id} className="text-[11px] font-semibold">
                          #{order.id.slice(-8).toUpperCase()}
                        </b>
                        <p className="mt-1 text-[10px] text-[#8a8070]">
                          {order.lines.reduce(
                            (count, line) =>
                              count +
                              line.quantity * (line.kind === 'bundle' ? line.productIds.length : 1),
                            0,
                          )}{' '}
                          items
                        </p>
                      </td>
                      <td className="px-3 py-4 text-[#817868]">{date(order.placedAt)}</td>
                      <td className="px-3 py-4">
                        <span className="text-[11px]">
                          {order.payment === 'Stripe' ? 'Online payment' : 'Cash on delivery'}
                        </span>
                        <p className="mt-1 text-[10px] text-[#817868]">{order.paymentStatus}</p>
                      </td>
                      <td className="px-3 py-4">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="px-3 py-4 text-right font-semibold tabular-nums">
                        {money(order.total)}
                      </td>
                      <td className="px-3 py-4">
                        <Button
                          small
                          href={`/admin/orders/${order.id}`}
                          aria-label={`View order ${order.id}`}
                        >
                          <LuArrowUpRight size={15} />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination
            count={detail.summary.totalOrders}
            page={page}
            size={10}
            onChange={(next) => {
              if (!loading) setPage(next);
            }}
          />
        </Panel>
        <div className="flex justify-end">
          <Button small variant="quiet" disabled={pending} onClick={() => setDeleting(true)}>
            Delete customer
          </Button>
        </div>
      </div>
      <Modal open={deleting} onClose={() => setDeleting(false)} title="Delete customer?">
        <p className="text-sm">
          Delete {customer.name}'s account and cart? Existing orders will remain. This cannot be
          undone.
        </p>
        <div className="mt-4 flex gap-3">
          <Button onClick={() => setDeleting(false)}>Cancel</Button>
          <Button variant="gold" loading={pending} onClick={handleDelete}>
            Confirm delete
          </Button>
        </div>
      </Modal>
    </>
  );
}
