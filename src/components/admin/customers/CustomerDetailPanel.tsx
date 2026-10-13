"use client";
import {
  LuMail,
  LuPhone,
  LuMapPin,
  LuHouse,
  LuBriefcase,
  LuArrowRight,
} from "react-icons/lu";
import { useAdminDispatch, useAdminSelector } from "@/redux/admin/hooks";
import { SetCustomerActive } from "@/redux/admin/actions/adminActions";
import type { AdminCustomer } from "../lib/types";
import { date, initials, money } from "../lib/utils";
import Panel, { panelTitle } from "../ui/Panel";
import { Badge, StatusBadge } from "../ui/Badge";
import { Toggle } from "../ui/Fields";
import Button from "../ui/Button";
import ProductThumb from "../ui/ProductThumb";
export default function CustomerDetailPanel({
  customer: c,
}: {
  customer: AdminCustomer;
}) {
  const state = useAdminSelector((s) => s.admin);
  const dispatch = useAdminDispatch();
  const orders = state.orders.filter((o) => o.customerId === c.id);
  return (
    <Panel>
      <div className="flex flex-wrap items-start gap-3">
        <span className="grid size-16 shrink-0 place-items-center rounded-full bg-[#fbf0d9] text-[24px] font-semibold text-[#a1762e]">
          {initials(c.name)}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className={panelTitle}>{c.name}</h2>
          <div className="my-2">
            <StatusBadge status={c.active ? "Active" : "Inactive"} />
          </div>
          <div className="space-y-2 text-[10px] text-[#938674]">
            <p className="flex items-center gap-2">
              <LuMapPin size={13} />
              {c.city}
            </p>
            <p className="flex items-center gap-2 break-all">
              <LuMail className="shrink-0" size={13} />
              {c.email}
            </p>
            <p className="flex items-center gap-2">
              <LuPhone size={13} />
              {c.phone}
            </p>
            <p>Joined {date(c.joinedAt)}</p>
          </div>
        </div>
      </div>
      <div className="my-5 grid grid-cols-2 gap-3 rounded-[15px] border border-[#eee5d7] bg-[#fcfaf5] p-4">
        <div>
          <span className="text-[10px] text-[#948773]">Orders</span>
          <b className="mt-1 block text-[22px]">{orders.length}</b>
        </div>
        <div>
          <span className="text-[10px] text-[#948773]">Order value</span>
          <b className="mt-1 block text-[18px]">
            {money(
              orders
                .filter((o) => o.status !== "Cancelled")
                .reduce((sum, o) => sum + o.total, 0),
            )}
          </b>
        </div>
      </div>
      <h3 className="text-[13px]! font-semibold!">Saved addresses</h3>
      <div className="mt-3 space-y-3">
        {c.addresses.map((a) => (
          <div
            key={a.id}
            className="flex items-start gap-3 rounded-xl border border-[#eee5d7] p-3"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#faf2e1] text-[#a87d35]">
              {a.label === "Work" ? (
                <LuBriefcase size={17} />
              ) : (
                <LuHouse size={17} />
              )}
            </span>
            <div>
              <b className="text-[11px]">{a.label}</b>
              {a.isDefault && (
                <span className="ml-2">
                  <Badge>Default</Badge>
                </span>
              )}
              <p className="mt-1 text-[10px] leading-5 text-[#938674]">
                {a.street}
                <br />
                {a.city}, {a.province} {a.postcode}
              </p>
            </div>
          </div>
        ))}
      </div>
      <div className="mb-3 mt-5 flex justify-between gap-2">
        <h3 className="text-[13px]! font-semibold!">Recent orders</h3>
        <Button href={`/admin/orders?customer=${c.id}`} small variant="quiet">
          View all
        </Button>
      </div>
      <div className="space-y-2">
        {orders.slice(0, 3).map((o) => (
          <div
            key={o.id}
            className="flex items-center gap-2 rounded-xl border border-[#eee5d7] p-2"
          >
            <ProductThumb src={o.products[0]?.images[0]} className="size-9" />
            <div className="min-w-0 flex-1">
              <b className="block text-[10px]">{o.id}</b>
              <span className="text-[9px] text-[#938674]">
                {date(o.placedAt)}
              </span>
            </div>
            <StatusBadge status={o.status} />
            <Button
              href={`/admin/orders/${o.id}`}
              small
              aria-label={`View ${o.id}`}
              className="size-7 min-h-7! px-0!"
            >
              <LuArrowRight size={12} />
            </Button>
          </div>
        ))}
      </div>
      <div className="mt-5 rounded-xl bg-[#faf6ed] p-3">
        <Toggle
          label="Account active"
          checked={c.active}
          disabled={state.pending[`customer-${c.id}`]}
          onChange={(active) => dispatch(SetCustomerActive(c.id, active))}
        />
      </div>
    </Panel>
  );
}
