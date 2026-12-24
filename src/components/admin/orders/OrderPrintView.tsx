'use client';
import { LuPrinter } from 'react-icons/lu';
import type { AdminOrder } from '../lib/types';
import { date, money } from '../lib/utils';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
export default function OrderPrintView({
  orders,
  open,
  onClose,
}: {
  orders: AdminOrder[];
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title="Order documents" wide>
      <div className="mb-4 print:hidden">
        <Button variant="gold" onClick={() => window.print()}>
          <LuPrinter size={16} />
          Print documents
        </Button>
      </div>
      <div className="space-y-5">
        {orders.map((o) => (
          <section
            key={o.id}
            className="break-inside-avoid rounded-2xl border border-[#e8e1d4] p-5"
          >
            <div className="flex flex-wrap justify-between gap-3">
              <b className="text-lg text-[#9e722e]">AB COLLECTIONS</b>
              <div className="text-right text-[11px]">
                <b>{o.id}</b>
                <p>{date(o.placedAt)}</p>
              </div>
            </div>
            <p className="text-[12px]">
              {o.address.name} · {o.address.phone}
              <br />
              {o.address.street}, {o.address.city}, {o.address.province}
            </p>
            <div className="my-4 border-y border-[#e8e1d4] py-3 text-[12px]">
              {o.lines.map((line) => (
                <p key={line.id} className="py-1">
                  {line.kind === 'bundle'
                    ? `${line.name}: ${line.productIds.map((id) => o.products.find((p) => p.id === id)?.name).join(' + ')}`
                    : o.products.find((p) => p.id === line.productId)?.name}{' '}
                  × {line.quantity}
                </p>
              ))}
            </div>
            <p className="text-[12px]">
              {o.payment === 'Stripe' ? 'Online payment' : 'Cash on delivery'} · {o.paymentStatus}
              <br />
              Tracking: {o.tracking || 'Not assigned'}
            </p>
            <div className="mt-3 text-right">
              <b>{money(o.total)}</b>
            </div>
          </section>
        ))}
      </div>
    </Modal>
  );
}
