"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { LuUsers, LuRepeat, LuUserPlus } from "react-icons/lu";
import { useAdminSelector } from "@/redux/admin/hooks";
import { initials, money } from "../lib/utils";
import PageHeader from "../ui/PageHeader";
import Button from "../ui/Button";
import Panel from "../ui/Panel";
import StatCard from "../ui/StatCard";
import { Field, Select } from "../ui/Fields";
import { StatusBadge } from "../ui/Badge";
import Pagination from "../ui/Pagination";
import EmptyState from "../ui/EmptyState";
import CustomerDetailPanel from "./CustomerDetailPanel";
export default function CustomersPage() {
  const state = useAdminSelector((s) => s.admin);
  const params = useSearchParams();
  const [selected, setSelected] = useState(
    params.get("customer") ?? state.customers[0]?.id ?? "",
  );
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("All");
  const [status, setStatus] = useState("All");
  const [page, setPage] = useState(1);
  useEffect(() => {
    const id = params.get("customer");
    if (id && state.customers.some((c) => c.id === id)) setSelected(id);
  }, [params, state.customers]);
  const rows = state.customers.filter(
    (c) =>
      `${c.name} ${c.email} ${c.phone}`
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (city === "All" || c.city === city) &&
      (status === "All" || c.active === (status === "Active")),
  );
  const customer = state.customers.find((c) => c.id === selected);
  const size = 8;
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / size)));
  return (
    <>
      <PageHeader
        title="The people behind each purchase."
        subtitle="Customer profiles, addresses and order history in one place."
        section="Customers"
        actions={
          <Button href="/admin/orders" variant="gold">
            View orders →
          </Button>
        }
      />
      <div className="grid min-w-0 items-start gap-5 2xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <StatCard
              label="Total customers"
              value={state.customers.length}
              icon={LuUsers}
            />
            <StatCard
              label="Returning customers"
              value={
                state.customers.filter(
                  (c) =>
                    state.orders.filter((o) => o.customerId === c.id).length >
                    1,
                ).length
              }
              icon={LuRepeat}
            />
            <StatCard
              label="New this month"
              value={
                state.customers.filter(
                  (c) =>
                    c.joinedAt.slice(0, 7) ===
                    new Date().toISOString().slice(0, 7),
                ).length
              }
              icon={LuUserPlus}
            />
          </div>
          <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_140px_150px]">
            <Field
              aria-label="Search customers"
              placeholder="Search name, email or phone..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
            />
            <Select
              aria-label="Customer city"
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                setPage(1);
              }}
            >
              <option value="All">All cities</option>
              {Array.from(new Set(state.customers.map((c) => c.city))).map(
                (c) => (
                  <option key={c}>{c}</option>
                ),
              )}
            </Select>
            <Select
              aria-label="Account status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="All">All statuses</option>
              <option>Active</option>
              <option>Inactive</option>
            </Select>
          </div>
          <Panel className="p-3!">
            <div className="min-w-0 overflow-x-auto">
              <table className="w-full min-w-[660px] text-left text-[11px]">
                <thead>
                  <tr className="bg-[#faf9f6] text-[10px] text-[#8f8270]">
                    {[
                      "Customer",
                      "City",
                      "Orders",
                      "Order value",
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
                  {rows.slice((current - 1) * size, current * size).map((c) => {
                    const orders = state.orders.filter(
                      (o) => o.customerId === c.id,
                    );
                    return (
                      <tr
                        key={c.id}
                        className={
                          selected === c.id
                            ? "border-b border-[#eee5d7] bg-[#fcf6e9]"
                            : "border-b border-[#eee5d7]"
                        }
                      >
                        <td className="px-3 py-4">
                          <button
                            type="button"
                            onClick={() => setSelected(c.id)}
                            className="flex items-center gap-3 text-left"
                          >
                            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#fbefd6] text-[12px] text-[#a2762d]">
                              {initials(c.name)}
                            </span>
                            <span>
                              <b className="block text-[11px]">{c.name}</b>
                              <span className="text-[9px] text-[#9b8f7c]">
                                {c.email}
                              </span>
                            </span>
                          </button>
                        </td>
                        <td className="px-3 py-4">{c.city}</td>
                        <td className="px-3 py-4">{orders.length}</td>
                        <td className="whitespace-nowrap px-3 py-4">
                          {money(
                            orders
                              .filter((o) => o.status !== "Cancelled")
                              .reduce((sum, o) => sum + o.total, 0),
                          )}
                        </td>
                        <td className="px-3 py-4">
                          <StatusBadge
                            status={c.active ? "Active" : "Inactive"}
                          />
                        </td>
                        <td className="px-3 py-4">
                          <Button
                            small
                            onClick={() => {
                              setSelected(c.id);
                              if (window.innerWidth < 1536)
                                setTimeout(
                                  () =>
                                    document
                                      .getElementById("customer-profile")
                                      ?.scrollIntoView({ behavior: "smooth" }),
                                  0,
                                );
                            }}
                          >
                            View
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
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
        </div>
        <div id="customer-profile" className="min-w-0 scroll-mt-6">
          {customer && <CustomerDetailPanel customer={customer} />}
        </div>
      </div>
    </>
  );
}
