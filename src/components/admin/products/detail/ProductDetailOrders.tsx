"use client";

import { useState } from "react";
import Link from "next/link";
import {
  LuArrowUpRight,
  LuClipboardList,
} from "react-icons/lu";
import type { AdminOrder } from "../../lib/types";
import { date, money, orderQuantity } from "../../lib/utils";
import Panel, { panelTitle } from "../../ui/Panel";
import { Badge, StatusBadge } from "../../ui/Badge";
import Pagination from "../../ui/Pagination";
import EmptyState from "../../ui/EmptyState";

export default function ProductDetailOrders({
  orders,
  productId,
}: {
  orders: AdminOrder[];
  productId: string;
}) {
  const [page, setPage] = useState(1);
  const size = 6;
  const current = Math.min(
    page,
    Math.max(1, Math.ceil(orders.length / size)),
  );

  const rows = orders.slice(
    (current - 1) * size,
    current * size,
  );

  function packaging(order: AdminOrder) {
    const bundle = order.lines.some(
      (line) =>
        line.kind === "bundle" &&
        line.productIds.includes(productId),
    );

    const single = order.lines.some(
      (line) =>
        line.kind === "product" &&
        line.productId === productId,
    );

    return bundle && single
      ? "Bundle + individual"
      : bundle
        ? "In a bundle"
        : "Individual";
  }

  return (
    <Panel>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <LuClipboardList
            size={20}
            className="text-[#b08c50]"
          />
          <h3 className={panelTitle}>
            Orders containing this product
          </h3>
        </div>
        <Badge tone="gray">{orders.length} orders</Badge>
      </div>

      {!rows.length ? (
        <EmptyState
          title="No orders for this product yet."
          text="Order activity will appear here after the first purchase."
        />
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {rows.map((order) => (
              <Link
                key={order.id}
                href={`/admin/orders/${order.id}`}
                className="block rounded-[16px] border border-[#ece4d7] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <b className="text-[12px]">#{order.id}</b>
                  <StatusBadge status={order.status} />
                </div>

                <p className="mt-2 text-[10px] text-[#9a907e]">
                  {order.address.name} · {date(order.placedAt)}
                </p>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[11px]">
                  <div>
                    <span className="block text-[#9a907e]">
                      {orderQuantity(order, productId)} units ·{" "}
                      {packaging(order)}
                    </span>
                    <b className="mt-1 block text-[#a4772e]">
                      Order total: {money(order.total)}
                    </b>
                  </div>
                  <LuArrowUpRight
                    size={17}
                    className="text-[#a4772e]"
                  />
                </div>
              </Link>
            ))}
          </div>

          <div className="hidden min-w-0 overflow-x-auto md:block">
            <table className="w-full min-w-[680px] text-left text-[11px]">
              <thead>
                <tr className="bg-[#faf8f4] text-[10px] text-[#9b907b]">
                  {[
                    "Order",
                    "Customer",
                    "Units",
                    "Purchase type",
                    "Status",
                    "Order total",
                    "View",
                  ].map((label) => (
                    <th
                      key={label}
                      className="px-3 py-3 font-medium"
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {rows.map((order) => (
                  <tr
                    key={order.id}
                    className="border-b border-[#f0e9dd]"
                  >
                    <td className="px-3 py-4">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="font-semibold text-[#72624a] hover:text-[#ac7e37]"
                      >
                        #{order.id}
                      </Link>
                      <p className="mt-1 text-[9px] text-[#a0927b]">
                        {date(order.placedAt)}
                      </p>
                    </td>

                    <td className="max-w-40 px-3 py-4">
                      <span className="block truncate">
                        {order.address.name}
                      </span>
                    </td>

                    <td className="px-3 py-4">
                      {orderQuantity(order, productId)}
                    </td>

                    <td className="px-3 py-4 text-[#958569]">
                      {packaging(order)}
                    </td>

                    <td className="px-3 py-4">
                      <StatusBadge status={order.status} />
                    </td>

                    <td className="whitespace-nowrap px-3 py-4 font-semibold text-[#a4772e]">
                      {money(order.total)}
                    </td>

                    <td className="px-3 py-4">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        aria-label={`View order ${order.id}`}
                        className="grid size-8 place-items-center rounded-xl border border-[#ece1cb] bg-[#faf5ea] text-[#a4772e]"
                      >
                        <LuArrowUpRight size={14} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <Pagination
        page={current}
        size={size}
        count={orders.length}
        onChange={setPage}
      />

      <p className="mt-3 text-[10px] leading-5 text-[#a09583]">
        Units count this product only, including bundle
        quantities. Order totals include all items and delivery;
        receipts retain the original product details.
      </p>
    </Panel>
  );
}