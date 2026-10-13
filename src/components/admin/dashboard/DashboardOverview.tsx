"use client";
import {
  LuShoppingCart,
  LuWallet,
  LuClipboardList,
  LuPackage,
  LuStar,
  LuArrowRight,
} from "react-icons/lu";
import Link from "next/link";
import { useAdminSelector } from "@/redux/admin/hooks";
import { availableStock, money, orderQuantity } from "../lib/utils";
import PageHeader from "../ui/PageHeader";
import Button from "../ui/Button";
import StatCard from "../ui/StatCard";
import Panel, { panelTitle } from "../ui/Panel";
import { Badge } from "../ui/Badge";
import ProductThumb from "../ui/ProductThumb";
import OrderTable from "../orders/OrderTable";
import SalesActivity from "./SalesActivity";
export default function DashboardOverview() {
  const state = useAdminSelector((s) => s.admin);
  const orders = state.orders;
  const low = state.products.filter(
    (p) =>
      p.publication === "Published" && availableStock(state, p) <= p.lowStock,
  ).length;
  const paid = orders
    .filter((o) => o.paymentStatus === "Paid" && o.status !== "Cancelled")
    .reduce((sum, o) => sum + o.total, 0);
  const tops = state.products
    .map((p) => ({
      p,
      quantity: orders
        .filter((o) => o.status === "Delivered")
        .reduce((sum, o) => sum + orderQuantity(o, p.id), 0),
    }))
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 3);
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
          value={orders.length}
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
          value={
            orders.filter((o) => !["Delivered", "Cancelled"].includes(o.status))
              .length
          }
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
      <div className="mb-5 grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <SalesActivity orders={orders} />
        <Panel>
          <h2 className={panelTitle}>Needs attention</h2>
          <div className="mt-4 space-y-3">
            {[
              {
                title: "Low-stock products",
                count: low,
                href: "/admin/inventory",
                icon: LuPackage,
              },
              {
                title: "New orders",
                count: orders.filter((o) => o.status === "Order placed").length,
                href: "/admin/orders",
                icon: LuShoppingCart,
              },
              {
                title: "Reviews awaiting approval",
                count: state.reviews.filter((r) => r.status === "Pending")
                  .length,
                href: "/admin/reviews",
                icon: LuStar,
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
                <span className="min-w-0 flex-1 text-[12px] font-medium">
                  {a.title}
                </span>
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
          <OrderTable orders={orders.slice(0, 4)} compact />
        </Panel>
        <Panel>
          <div className="flex justify-between gap-2">
            <h2 className={panelTitle}>Top products</h2>
            <Link href="/admin/products" className="text-[10px] text-[#a47732]">
              View all →
            </Link>
          </div>
          <div className="mt-4 divide-y divide-[#eee7dc]">
            {tops.map(({ p, quantity }, i) => (
              <Link
                key={p.id}
                href={`/admin/products/${p.id}/edit`}
                className="flex items-center gap-3 py-4"
              >
                <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-[#bf9654] text-[10px] text-white">
                  {i + 1}
                </span>
                <ProductThumb src={p.images[0]} name={p.name} />
                <div className="min-w-0 flex-1">
                  <b className="line-clamp-2 block text-[11px] leading-5">
                    {p.name}
                  </b>
                  <span className="text-[9px] text-[#9a9385]">
                    {quantity} delivered units
                  </span>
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
