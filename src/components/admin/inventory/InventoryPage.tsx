"use client";
import { useState } from "react";
import { LuBoxes, LuLockKeyhole, LuPackage, LuPlus } from "react-icons/lu";
import { useAdminSelector } from "@/redux/admin/hooks";
import { availableStock, reservedStock, date } from "../lib/utils";
import PageHeader from "../ui/PageHeader";
import StatCard from "../ui/StatCard";
import Button from "../ui/Button";
import Panel, { panelTitle } from "../ui/Panel";
import { Field, Select } from "../ui/Fields";
import ProductThumb from "../ui/ProductThumb";
import { StatusBadge } from "../ui/Badge";
import Pagination from "../ui/Pagination";
import EmptyState from "../ui/EmptyState";
import StockAdjustmentForm from "./StockAdjustmentForm";
export default function InventoryPage() {
  const state = useAdminSelector((s) => s.admin);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [category, setCategory] = useState("All");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(state.products[0]?.id ?? "");
  const label = (p: (typeof state.products)[number]) =>
    availableStock(state, p) === 0
      ? "Out of stock"
      : availableStock(state, p) <= p.lowStock
        ? "Low stock"
        : "In stock";
  const rows = state.products.filter(
    (p) =>
      `${p.name} ${p.sku}`.toLowerCase().includes(query.toLowerCase()) &&
      (category === "All" || p.category === category) &&
      (status === "All" || label(p) === status),
  );
  const size = 7;
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / size)));
  return (
    <>
      <PageHeader
        title="Every essential, accounted for."
        subtitle="Keep available stock and reservations in view."
        section="Inventory"
        actions={
          <Button
            variant="gold"
            onClick={() =>
              document
                .getElementById("stock-adjustment")
                ?.scrollIntoView({ behavior: "smooth", block: "center" })
            }
          >
            <LuPlus size={16} />
            Adjust stock
          </Button>
        }
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <StatCard
          label="Available units"
          value={state.products.reduce(
            (sum, p) => sum + availableStock(state, p),
            0,
          )}
          icon={LuBoxes}
        />
        <StatCard
          label="Reserved units"
          value={state.products.reduce(
            (sum, p) => sum + reservedStock(state.orders, p.id),
            0,
          )}
          icon={LuLockKeyhole}
        />
        <StatCard
          label="Low-stock products"
          value={
            state.products.filter((p) => availableStock(state, p) <= p.lowStock)
              .length
          }
          icon={LuPackage}
        />
      </div>
      <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_170px_170px]">
        <Field
          aria-label="Search stock"
          placeholder="Search product or SKU..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
        />
        <Select
          aria-label="Category"
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
        >
          <option value="All">All categories</option>
          {state.categories.map((c) => (
            <option key={c.id}>{c.name}</option>
          ))}
        </Select>
        <Select
          aria-label="Stock status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="All">All stock statuses</option>
          <option>In stock</option>
          <option>Low stock</option>
          <option>Out of stock</option>
        </Select>
      </div>
      <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-5">
          <Panel className="p-3!">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[670px] text-left text-[11px]">
                <thead>
                  <tr className="bg-[#faf9f6] text-[10px] text-[#898173]">
                    {[
                      "Product",
                      "Available",
                      "Reserved",
                      "Total",
                      "Status",
                      "Action",
                    ].map((label) => (
                      <th key={label} className="px-3 py-3 font-medium">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice((current - 1) * size, current * size).map((p) => (
                    <tr
                      key={p.id}
                      className={
                        selected === p.id
                          ? "border-b border-[#eee7dc] bg-[#fcf5e8]"
                          : "border-b border-[#eee7dc]"
                      }
                    >
                      <td className="px-3 py-4">
                        <div className="flex max-w-56 items-center gap-2">
                          <ProductThumb src={p.images[0]} name={p.name} />
                          <div className="min-w-0">
                            <b className="line-clamp-2 block text-[11px] leading-5">
                              {p.name}
                            </b>
                            <p className="text-[9px] text-[#9a8f7c]">{p.sku}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-4">{availableStock(state, p)}</td>
                      <td className="px-3 py-4">
                        {reservedStock(state.orders, p.id)}
                      </td>
                      <td className="px-3 py-4">{p.stock}</td>
                      <td className="px-3 py-4">
                        <StatusBadge status={label(p)} />
                      </td>
                      <td className="px-3 py-4">
                        <Button small onClick={() => setSelected(p.id)}>
                          Adjust
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!rows.length && <EmptyState />}
            <Pagination
              count={rows.length}
              page={current}
              size={size}
              onChange={setPage}
            />
          </Panel>
          <Panel>
            <h2 className={panelTitle}>Recent adjustments</h2>
            <div className="mt-4 space-y-3">
              {state.adjustments.slice(0, 6).map((a) => (
                <div
                  key={a.id}
                  className="flex flex-wrap items-center gap-3 border-b border-[#eee7dc] pb-3"
                >
                  <ProductThumb
                    src={
                      state.products.find((p) => p.id === a.productId)
                        ?.images[0]
                    }
                    className="size-9"
                  />
                  <div className="min-w-0 flex-1">
                    <b className="block text-[11px]">
                      {state.products.find((p) => p.id === a.productId)?.name}
                    </b>
                    <p className="text-[9px] text-[#9a8f7c]">
                      {date(a.date, true)} · {a.reason} · {a.by}
                    </p>
                  </div>
                  <b
                    className={
                      a.delta > 0
                        ? "text-[12px] text-[#3d814e]"
                        : "text-[12px] text-[#b55a44]"
                    }
                  >
                    {a.delta > 0 ? "+" : ""}
                    {a.delta}
                  </b>
                </div>
              ))}
            </div>
          </Panel>
        </div>
        <div id="stock-adjustment" className="min-w-0 scroll-mt-6">
          <StockAdjustmentForm productId={selected} />
        </div>
      </div>
    </>
  );
}
