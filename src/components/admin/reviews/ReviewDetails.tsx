"use client";
import { useEffect, useState } from "react";
import { useAdminDispatch, useAdminSelector } from "@/redux/admin/hooks";
import { ModerateReview } from "@/redux/admin/actions/adminActions";
import type { AdminReview } from "../lib/types";
import Panel, { panelTitle } from "../ui/Panel";
import ProductThumb from "../ui/ProductThumb";
import { Badge, StatusBadge } from "../ui/Badge";
import { Textarea } from "../ui/Fields";
import Button from "../ui/Button";
import { date } from "../lib/utils";
import { Stars, isVerifiedReview } from "./ReviewCard";
export default function ReviewDetails({ review: r }: { review: AdminReview }) {
  const state = useAdminSelector((s) => s.admin);
  const dispatch = useAdminDispatch();
  const [reply, setReply] = useState(r.reply);
  useEffect(() => setReply(r.reply), [r.id, r.reply]);
  const p = state.products.find((p) => p.id === r.productId);
  const customer = state.customers.find((c) => c.id === r.customerId);
  const order = state.orders.find((o) => o.id === r.orderId);
  return (
    <Panel>
      <h2 className={`${panelTitle} mb-4`}>Review details</h2>
      <div className="flex items-center gap-3 rounded-xl border border-[#eee5d7] p-3">
        <ProductThumb src={p?.images[0]} name={p?.name} />
        <b className="text-[12px] leading-5">{p?.name}</b>
      </div>
      <div className="my-4 space-y-2">
        <span className="text-[10px] text-[#9d8e77]">Customer</span>
        <b className="block text-[12px]">{customer?.name}</b>
        <span className="block break-all text-[10px] text-[#9d8e77]">
          {customer?.email}
        </span>
        {isVerifiedReview(r, state) && (
          <Badge tone="green">Verified purchase</Badge>
        )}
      </div>
      {order && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#faf7f0] p-3">
          <Button small variant="quiet" href={`/admin/orders/${order.id}`}>
            {order.id} →
          </Button>
          <StatusBadge status={order.status} />
        </div>
      )}
      <div className="border-t border-[#eee5d7] pt-4">
        <div className="flex flex-wrap gap-3">
          <Stars rating={r.rating} />
          <span className="text-[9px] text-[#9c8d77]">{date(r.date)}</span>
        </div>
        <b className="mt-3 block text-[13px]">{r.title}</b>
        <p className="my-3 text-[11px] leading-6 text-[#958976]">{r.message}</p>
        <Textarea
          label="Admin reply"
          value={reply}
          maxLength={1000}
          onChange={(e) => setReply(e.target.value)}
          placeholder="Write a helpful reply..."
        />
        <Button
          variant="gold"
          className="mt-3 w-full"
          loading={state.pending[`review-${r.id}`]}
          onClick={() => dispatch(ModerateReview(r.id, "Published", reply))}
        >
          Publish review & reply
        </Button>
        <p className="mt-3 text-[10px] leading-5 text-[#9f927e]">
          Only published reviews affect the storefront rating.
        </p>
      </div>
    </Panel>
  );
}
