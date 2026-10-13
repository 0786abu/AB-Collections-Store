"use client";

import { useState } from "react";
import Link from "next/link";
import {
  LuArrowUpRight,
  LuMessagesSquare,
} from "react-icons/lu";
import type { AdminProduct, AdminState } from "../../lib/types";
import { date, initials } from "../../lib/utils";
import Panel, { panelTitle } from "../../ui/Panel";
import Button from "../../ui/Button";
import { Badge, StatusBadge } from "../../ui/Badge";
import EmptyState from "../../ui/EmptyState";
import Pagination from "../../ui/Pagination";
import {
  Stars,
  isVerifiedReview,
} from "../../reviews/ReviewCard";
import type { getProductActivity } from "./productDetailData";

export default function ProductDetailReviews({
  product: p,
  state,
  activity,
}: {
  product: AdminProduct;
  state: AdminState;
  activity: ReturnType<typeof getProductActivity>;
}) {
  const [page, setPage] = useState(1);
  const size = 4;
  const current = Math.min(
    page,
    Math.max(1, Math.ceil(activity.reviews.length / size)),
  );

  return (
    <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,.75fr)_minmax(0,1.6fr)]">
      <Panel>
        <h3 className={`${panelTitle} mb-4`}>
          Customer sentiment
        </h3>

        <div className="rounded-[20px] border border-[#ece1cd] bg-[#fbf6ec] p-5 text-center">
          <strong className="block text-[42px] leading-none tracking-[-0.04em] text-[#a57932]">
            {activity.rating === null
              ? "—"
              : activity.rating.toFixed(1)}
          </strong>

          {activity.rating !== null && (
            <span className="mt-3 inline-block">
              <Stars rating={Math.round(activity.rating)} />
            </span>
          )}

          <p className="mt-3 text-[10px] text-[#a08b67]">
            {activity.published.length} published reviews
          </p>
        </div>

        <div className="my-5 space-y-3">
          {[5, 4, 3, 2, 1].map((stars) => {
            const amount = activity.published.filter(
              (review) => review.rating === stars,
            ).length;

            const percent = activity.published.length
              ? (amount / activity.published.length) * 100
              : 0;

            return (
              <div
                key={stars}
                className="grid grid-cols-[34px_minmax(0,1fr)_22px] items-center gap-2 text-[10px] text-[#9f8c6e]"
              >
                <span>{stars} star</span>

                <svg
                  viewBox="0 0 100 5"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="h-1.5 w-full overflow-hidden rounded-full"
                >
                  <rect
                    width="100"
                    height="5"
                    fill="#f0e9dd"
                  />
                  <rect
                    width={percent}
                    height="5"
                    rx="2.5"
                    fill="#bf995d"
                  />
                </svg>

                <span className="text-right">{amount}</span>
              </div>
            );
          })}
        </div>

        <p className="text-[10px] leading-5 text-[#a09583]">
          Only published reviews affect the rating. A verified
          badge requires a matching delivered order.
        </p>

        <Button
          href={`/admin/reviews?product=${encodeURIComponent(p.id)}`}
          small
          className="mt-4 w-full"
        >
          Manage reviews
          <LuArrowUpRight size={13} />
        </Button>
      </Panel>

      <Panel>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className={panelTitle}>Product feedback</h3>
          <Badge tone="gray">
            {activity.reviews.length} total reviews
          </Badge>
        </div>

        {activity.reviews.length ? (
          <div className="space-y-3">
            {activity.reviews
              .slice((current - 1) * size, current * size)
              .map((review) => {
                const customer = state.customers.find(
                  (item) => item.id === review.customerId,
                );

                return (
                  <article
                    key={review.id}
                    className="rounded-[17px] border border-[#ede5d6] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="grid size-9 shrink-0 place-items-center rounded-full border border-white bg-[#f4e9d4] text-[11px] text-[#a88242]">
                          {initials(customer?.name ?? "Customer")}
                        </span>

                        <div className="min-w-0">
                          <b className="block break-words text-[11px]">
                            {customer?.name ?? "Customer"}
                          </b>
                          <p className="mt-0.5 text-[9px] text-[#a39681]">
                            {date(review.date)}
                          </p>
                        </div>
                      </div>

                      <StatusBadge status={review.status} />
                    </div>

                    <div className="my-3 flex flex-wrap items-center gap-2">
                      <Stars rating={review.rating} />
                      {isVerifiedReview(review, state) && (
                        <Badge tone="green">
                          Verified purchase
                        </Badge>
                      )}
                    </div>

                    <b className="block text-[12px] leading-6">
                      {review.title}
                    </b>
                    <p className="mt-1 break-words text-[11px] leading-6 text-[#918774]">
                      {review.message}
                    </p>

                    {review.reply && (
                      <div className="mt-3 rounded-xl bg-[#faf6ed] p-3">
                        <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-[#ab8749]">
                          <LuMessagesSquare size={12} />
                          AB Collections reply
                        </span>
                        <p className="mt-1 break-words text-[11px] leading-5 text-[#94866e]">
                          {review.reply}
                        </p>
                      </div>
                    )}

                    <Link
                      href={`/admin/reviews?product=${encodeURIComponent(p.id)}&status=${review.status}&review=${review.id}`}
                      className="mt-3 inline-flex items-center gap-1 text-[10px] text-[#ab8749]"
                    >
                      Open moderation
                      <LuArrowUpRight size={12} />
                    </Link>
                  </article>
                );
              })}
          </div>
        ) : (
          <EmptyState
            title="No feedback yet."
            text="Customer reviews for this product will appear here."
          />
        )}

        <Pagination
          page={current}
          size={size}
          count={activity.reviews.length}
          onChange={setPage}
        />
      </Panel>
    </div>
  );
}