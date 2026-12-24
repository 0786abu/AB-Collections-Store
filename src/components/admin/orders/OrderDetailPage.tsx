'use client';
import { GetAdminOrder } from '@/redux/admin/actions/orderActions';

import { useEffect, useState } from 'react';
import {
  LuArrowLeft,
  LuPrinter,
  LuUserRound,
  LuMapPin,
  LuTruck,
  LuCreditCard,
} from 'react-icons/lu';
import { useAdminDispatch, useAdminSelector } from '@/redux/admin/hooks';
import { UpdateOrderStatus, SaveOrderDetails } from '@/redux/admin/actions/adminActions';
import type { OrderStatus } from '@/types';
import { ORDER_STEPS } from '../lib/types';
import { date, money } from '../lib/utils';
import PageHeader from '../ui/PageHeader';
import Button from '../ui/Button';
import Panel, { panelTitle } from '../ui/Panel';
import { StatusBadge } from '../ui/Badge';
import { Field, Select, Textarea } from '../ui/Fields';
import Modal from '../ui/Modal';
import EmptyState from '../ui/EmptyState';
import OrderItems from './OrderItems';
import OrderSummary from './OrderSummary';
import OrderTimeline from './OrderTimeline';
import OrderPrintView from './OrderPrintView';
export default function OrderDetailPage({ id }: { id: string }) {
  const dispatch = useAdminDispatch();
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    setLoaded(false);
    void dispatch(GetAdminOrder(id)).then(() => setLoaded(true));
  }, [id, dispatch]);
  const state = useAdminSelector((s) => s.admin);
  const order = state.orders.find((o) => o.id === id);
  const [statusOpen, setStatusOpen] = useState(false);
  const [status, setStatus] = useState<OrderStatus>('Confirmed');
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [note, setNote] = useState(order?.note ?? '');
  const [courier, setCourier] = useState(order?.courier ?? '');
  const [tracking, setTracking] = useState(order?.tracking ?? '');
  const [print, setPrint] = useState(false);
  useEffect(() => {
    setNote(order?.note || '');
  }, [order?.note]);
  if (!order && !loaded) return <p role="status">Loading order…</p>;
  if (!order)
    return (
      <>
        <PageHeader
          title="Order not found."
          section="Orders"
          actions={<Button href="/admin/orders">Back to orders</Button>}
        />
        <EmptyState title="This order is unavailable." />
      </>
    );
  const terminal = ['Delivered', 'Cancelled'].includes(order.status);
  const options = ORDER_STEPS.filter(
    (s) => ORDER_STEPS.indexOf(s) > ORDER_STEPS.indexOf(order.status),
  );
  if (
    order.paymentDetails?.status !== 'paid' &&
    ['Order placed', 'Confirmed'].includes(order.status)
  )
    options.push('Cancelled');
  return (
    <>
      <PageHeader
        title={`Order #${order.id}`}
        subtitle={`Placed ${date(order.placedAt, true)}`}
        section="Order details"
        actions={
          <>
            <Button href="/admin/orders" variant="quiet">
              <LuArrowLeft size={15} />
              Back
            </Button>
            <Button onClick={() => setPrint(true)}>
              <LuPrinter size={15} />
              Print invoice
            </Button>
            <Button
              variant="gold"
              disabled={terminal || order.phase === 'pending'}
              onClick={() => {
                setStatus(options[0]);
                setStatusOpen(true);
              }}
            >
              Update status
            </Button>
          </>
        }
      />
      <div className="mb-5">
        <StatusBadge status={order.status} />
      </div>
      <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-5">
          <OrderItems order={order} />
          <OrderSummary order={order} />
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            <Panel>
              <h2 className={`${panelTitle} flex items-center gap-2`}>
                <LuUserRound size={17} />
                Customer
              </h2>
              <b className="mt-3 block text-[13px]">{order.address.name}</b>
              <p className="text-[11px] text-[#858074]">
                {order.address.phone}
                <br />
                {order.address.city}
              </p>
            </Panel>
            <Panel>
              <h2 className={`${panelTitle} flex items-center gap-2`}>
                <LuMapPin size={17} />
                Shipping address
              </h2>
              <p className="text-[11px] leading-6 text-[#858074]">
                {order.address.name}
                <br />
                {order.address.street}
                <br />
                {order.address.city}, {order.address.province}
              </p>
            </Panel>
          </div>
          <Panel>
            <Textarea
              label="Internal note"
              value={note}
              maxLength={1000}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add a note about this order..."
            />
            <Button
              small
              variant="gold"
              className="mt-3"
              loading={state.pending[`details-${id}`]}
              onClick={() =>
                dispatch(
                  SaveOrderDetails(id, {
                    note,
                    courier: order.courier,
                    tracking: order.tracking,
                  }),
                )
              }
            >
              Save note
            </Button>
          </Panel>
        </div>
        <div className="min-w-0 space-y-5">
          <OrderTimeline order={order} />
          <Panel>
            <div className="flex flex-wrap justify-between gap-2">
              <h2 className={`${panelTitle} flex items-center gap-2`}>
                <LuTruck size={18} />
                Shipment details
              </h2>
              <button
                type="button"
                onClick={() => {
                  setCourier(order.courier);
                  setTracking(order.tracking);
                  setDetailsOpen(true);
                }}
                className="text-[#a17632]"
              >
                Edit tracking
              </button>
            </div>
            <dl className="mt-4 space-y-3 text-[11px]">
              <div className="flex justify-between gap-3">
                <dt className="text-[#8c867b]">Courier</dt>
                <dd>{order.courier || 'Not assigned'}</dd>
              </div>
              <div className="flex flex-wrap justify-between gap-3">
                <dt className="text-[#8c867b]">Tracking</dt>
                <dd className="break-all">{order.tracking || 'Not assigned'}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#8c867b]">Delivery</dt>
                <dd>{order.deliveryMethod}</dd>
              </div>
            </dl>
          </Panel>
          <Panel>
            <h2 className={`${panelTitle} flex items-center gap-2`}>
              <LuCreditCard size={18} />
              Payment details
            </h2>
            <p className="text-[12px]">
              {order.payment === 'Stripe' ? 'Online payment' : 'Cash on delivery'}
            </p>
            {order.paymentDetails?.intentId && (
              <p className="text-xs break-all">
                Payment reference: {order.paymentDetails.intentId}
              </p>
            )}
            <StatusBadge status={order.paymentStatus} />
            <div className="mt-4 flex justify-between gap-3 text-[12px]">
              <span className="text-[#8c867b]">Order value</span>
              <b>{money(order.total)}</b>
            </div>
            <Button href="/admin/payments" variant="quiet" small className="mt-3">
              Manage payment
            </Button>
          </Panel>
        </div>
      </div>
      <Modal open={statusOpen} onClose={() => setStatusOpen(false)} title="Update order status">
        <Select
          label="Next status"
          value={status}
          onChange={(e) => setStatus(e.target.value as OrderStatus)}
        >
          {options.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </Select>
        <p className="text-[11px] leading-5 text-[#8c867b]">
          The order journey will record this update. Delivered and cancelled orders are final.
        </p>
        <Button
          variant="gold"
          loading={state.pending[`order-${id}`]}
          onClick={async () => {
            if (await dispatch(UpdateOrderStatus(id, status))) setStatusOpen(false);
          }}
        >
          Save status
        </Button>
      </Modal>
      <Modal open={detailsOpen} onClose={() => setDetailsOpen(false)} title="Shipment details">
        <div className="space-y-4">
          <Field label="Courier" value={courier} onChange={(e) => setCourier(e.target.value)} />
          <Field
            label="Tracking reference"
            value={tracking}
            onChange={(e) => setTracking(e.target.value)}
          />
          <Button
            variant="gold"
            loading={state.pending[`details-${id}`]}
            onClick={async () => {
              if (await dispatch(SaveOrderDetails(id, { courier, tracking, note: order.note })))
                setDetailsOpen(false);
            }}
          >
            Save tracking
          </Button>
        </div>
      </Modal>
      <OrderPrintView orders={[order]} open={print} onClose={() => setPrint(false)} />
    </>
  );
}
