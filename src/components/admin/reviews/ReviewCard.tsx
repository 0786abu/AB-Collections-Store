"use client";
import { LuStar, LuCheck, LuX } from "react-icons/lu";
import type { AdminReview, AdminState } from "../lib/types";
import { useAdminDispatch, useAdminSelector } from "@/redux/admin/hooks";
import { ModerateReview } from "@/redux/admin/actions/adminActions";
import { date, initials } from "../lib/utils";
import ProductThumb from "../ui/ProductThumb";
import { Badge, StatusBadge } from "../ui/Badge";
import Button from "../ui/Button";
export function Stars({ rating }: { rating: number }) {
  return (
    <span
      className="inline-flex gap-0.5 text-[#c19143]"
      aria-label={`${rating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <LuStar
          key={n}
          size={14}
          fill={n <= rating ? "currentColor" : "none"}
          strokeWidth={1.3}
        />
      ))}
    </span>
  );
}
export const isVerifiedReview = (
  review: AdminReview,
  state: Pick<AdminState, "orders">,
) =>
  state.orders.some(
    (o) =>
      o.id === review.orderId &&
      o.customerId === review.customerId &&
      o.status === "Delivered" &&
      o.products.some((p) => p.id === review.productId),
  );
export default function ReviewCard({
  review: r,
  selected,
  onSelect,
}: {
  review: AdminReview;
  selected: boolean;
  onSelect: () => void;
}) {
  const state = useAdminSelector((s) => s.admin);
  const dispatch = useAdminDispatch();
  const p = state.products.find((p) => p.id === r.productId);
  const customer = state.customers.find((c) => c.id === r.customerId);
  return (
    <article
      className={`rounded-[20px] border bg-white p-4 shadow-[0_3px_13px_#93734408] ${selected ? "border-[#d6ba87]" : "border-[#eee6d9]"}`}
    >
      <div className="flex min-w-0 gap-3 sm:gap-4">
        <ProductThumb
          src={p?.images[0]}
          name={p?.name}
          className="size-16 sm:h-28 sm:w-24"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <button
              type="button"
              onClick={onSelect}
              className="text-left text-[12px]! font-semibold! leading-5!"
            >
              {p?.name}
            </button>
            <StatusBadge status={r.status} />
          </div>
          <div className="my-2 flex flex-wrap items-center gap-2">
            <span className="grid size-6 place-items-center rounded-full bg-[#fbefd8] text-[9px] text-[#a17835]">
              {initials(customer?.name ?? "Customer")}
            </span>
            <span className="text-[10px]">{customer?.name}</span>
            {isVerifiedReview(r, state) && (
              <Badge tone="green">Verified purchase</Badge>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Stars rating={r.rating} />
            <span className="text-[9px] text-[#9b8c76]">{date(r.date)}</span>
          </div>
          <b className="mt-2 block text-[12px]">{r.title}</b>
          <p className="mt-1 line-clamp-3 text-[11px] leading-5 text-[#918576]">
            {r.message}
          </p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap justify-end gap-2">
        <Button small onClick={onSelect}>
          View details
        </Button>
        {r.status !== "Published" && (
          <Button
            small
            variant="gold"
            loading={state.pending[`review-${r.id}`]}
            onClick={() => dispatch(ModerateReview(r.id, "Published"))}
          >
            <LuCheck size={13} />
            Approve
          </Button>
        )}
        {r.status !== "Rejected" && (
          <Button
            small
            disabled={state.pending[`review-${r.id}`]}
            onClick={() => dispatch(ModerateReview(r.id, "Rejected"))}
          >
            <LuX size={13} />
            Reject
          </Button>
        )}
      </div>
    </article>
  );
}
