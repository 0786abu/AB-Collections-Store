"use client";
import { LuArrowRight } from "react-icons/lu";
import type { AdminOrder } from "../lib/types";
import { date, itemCount, money, orderProductIds } from "../lib/utils";
import ProductThumb from "../ui/ProductThumb";
import { Badge, StatusBadge } from "../ui/Badge";
import Button from "../ui/Button";
import EmptyState from "../ui/EmptyState";
export default function OrderTable({
  orders,
  compact = false,
  selected = [],
  onSelect,
}: {
  orders: AdminOrder[];
  compact?: boolean;
  selected?: string[];
  onSelect?: (id: string) => void;
}) {
  if (!orders.length) return <EmptyState />;
  const photos = (o: AdminOrder) => (
    <div className="flex -space-x-1">
      {orderProductIds(o)
        .slice(0, 2)
        .map((id, i) => (
          <ProductThumb
            key={`${id}-${i}`}
            src={o.products.find((p) => p.id === id)?.images[0]}
            className="size-9 border-2 border-white"
          />
        ))}
    </div>
  );
  return (
    <>
      <div className="space-y-3 md:hidden">
        {orders.map((o) => (
          <div
            key={o.id}
            className="rounded-[17px] border border-[#eee7dc] p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {onSelect && (
                  <input
                    type="checkbox"
                    aria-label={`Select order ${o.id}`}
                    checked={selected.includes(o.id)}
                    onChange={() => onSelect(o.id)}
                    className="size-4 accent-[#b38b4d]"
                  />
                )}
                <b className="text-[12px]">{o.id}</b>
              </div>
              <StatusBadge status={o.status} />
            </div>
            <p className="mt-1 text-[10px] text-[#8c887d]">
              {o.address.name} · {date(o.placedAt)}
            </p>
            <div className="mt-3 flex items-center justify-between gap-3">
              {photos(o)}
              <div className="text-right">
                <b className="block text-[14px]">{money(o.total)}</b>
                <span className="text-[10px] text-[#8b8477]">
                  {itemCount(o)} items
                </span>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#eee7dc] pt-3">
              <Badge tone="gray">
                {o.payment === "Cash on delivery" ? "COD" : "Bank transfer"}
              </Badge>
              <Button href={`/admin/orders/${o.id}`} small>
                View <LuArrowRight size={13} />
              </Button>
            </div>
          </div>
        ))}
      </div>
      <div className="hidden min-w-0 overflow-x-auto md:block">
        <table
          className={`w-full text-left text-[11px] ${compact ? "min-w-[620px]" : "min-w-[920px]"}`}
        >
          <thead>
            <tr className="border-b border-[#eee9e1] bg-[#faf9f6] text-[10px] text-[#76746b]">
              {onSelect && (
                <th className="rounded-l-xl px-3 py-3 font-medium">Select</th>
              )}
              <th className="px-3 py-3 font-medium">Order</th>
              <th className="px-3 py-3 font-medium">Customer</th>
              <th className="px-3 py-3 font-medium">Items</th>
              <th className="px-3 py-3 font-medium">Total</th>
              {!compact && <th className="px-3 py-3 font-medium">Payment</th>}
              <th className="px-3 py-3 font-medium">Status</th>
              <th className="rounded-r-xl px-3 py-3 text-right font-medium">
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr
                key={o.id}
                className={
                  selected.includes(o.id)
                    ? "border-b border-[#f0ebe3] bg-[#fcf7ed]"
                    : "border-b border-[#f0ebe3]"
                }
              >
                {onSelect && (
                  <td className="px-3 py-4">
                    <input
                      type="checkbox"
                      aria-label={`Select order ${o.id}`}
                      checked={selected.includes(o.id)}
                      onChange={() => onSelect(o.id)}
                      className="size-4 accent-[#b38b4d]"
                    />
                  </td>
                )}
                <td className="px-3 py-4">
                  <b className="block whitespace-nowrap text-[#30332c]">
                    {o.id}
                  </b>
                  <span className="mt-1 block text-[9px] text-[#9b978e]">
                    {date(o.placedAt, true)}
                  </span>
                </td>
                <td className="px-3 py-4">
                  <span className="block">{o.address.name}</span>
                  <span className="mt-1 block text-[9px] text-[#9b978e]">
                    {o.address.city}
                  </span>
                </td>
                <td className="px-3 py-4">
                  <div className="flex items-center gap-2">
                    {photos(o)}
                    <div>
                      <span className="whitespace-nowrap text-[10px]">
                        {itemCount(o)} items
                      </span>
                      {o.lines.some((l) => l.kind === "bundle") && (
                        <div className="mt-1">
                          <Badge>Bundle</Badge>
                        </div>
                      )}
                    </div>
                  </div>
                </td>
                <td className="whitespace-nowrap px-3 py-4 font-semibold">
                  {money(o.total)}
                </td>
                {!compact && (
                  <td className="px-3 py-4">
                    <span className="block text-[10px]">
                      {o.payment === "Cash on delivery"
                        ? "COD"
                        : "Bank transfer"}
                    </span>
                    <span className="mt-1 block text-[9px] text-[#9b978e]">
                      {o.paymentStatus}
                    </span>
                  </td>
                )}
                <td className="px-3 py-4">
                  <StatusBadge status={o.status} />
                </td>
                <td className="px-3 py-4 text-right">
                  <Button href={`/admin/orders/${o.id}`} small>
                    View <LuArrowRight size={12} />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
