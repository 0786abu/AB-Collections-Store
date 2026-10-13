"use client";
import { useState } from "react";
import { LuClock, LuFileCheck, LuStar } from "react-icons/lu";
import { useAdminSelector } from "@/redux/admin/hooks";
import PageHeader from "../ui/PageHeader";
import StatCard from "../ui/StatCard";
import Button from "../ui/Button";
import Tabs from "../ui/Tabs";
import { Field, Select } from "../ui/Fields";
import EmptyState from "../ui/EmptyState";
import Pagination from "../ui/Pagination";
import ReviewCard from "./ReviewCard";
import ReviewDetails from "./ReviewDetails";
const tabs = ["Pending", "Published", "Rejected"] as const;
export default function ReviewsPage() {
  const state = useAdminSelector((s) => s.admin);
  const [tab, setTab] = useState<(typeof tabs)[number]>("Pending");
  const [query, setQuery] = useState("");
  const [rating, setRating] = useState("All");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(state.reviews[0]?.id ?? "");
  const published = state.reviews.filter((r) => r.status === "Published");
  const average = published.length
    ? (
        published.reduce((sum, r) => sum + r.rating, 0) / published.length
      ).toFixed(1)
    : "—";
  const rows = state.reviews.filter(
    (r) =>
      r.status === tab &&
      (rating === "All" || r.rating === Number(rating)) &&
      `${state.products.find((p) => p.id === r.productId)?.name} ${state.customers.find((c) => c.id === r.customerId)?.name} ${r.title}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / 5)));
  const review = rows.find((r) => r.id === selected) ?? rows[0];
  return (
    <>
      <PageHeader
        title="Every experience, thoughtfully heard."
        subtitle="Review feedback and publish useful customer experiences."
        section="Reviews"
        actions={
          <Button
            variant="gold"
            onClick={() => {
              setTab("Pending");
              setPage(1);
            }}
          >
            Review pending
          </Button>
        }
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <StatCard
          label="Pending reviews"
          value={state.reviews.filter((r) => r.status === "Pending").length}
          icon={LuClock}
        />
        <StatCard
          label="Published reviews"
          value={published.length}
          icon={LuFileCheck}
        />
        <StatCard
          label="Average rating"
          value={`${average} / 5`}
          icon={LuStar}
        />
      </div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Tabs
          items={tabs}
          value={tab}
          onChange={(value) => {
            setTab(value);
            setPage(1);
          }}
        />
        <div className="grid min-w-0 gap-2 sm:grid-cols-[minmax(0,1fr)_120px]">
          <Field
            aria-label="Search reviews"
            placeholder="Search product or customer..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
          <Select
            aria-label="Rating"
            value={rating}
            onChange={(e) => {
              setRating(e.target.value);
              setPage(1);
            }}
          >
            <option value="All">All ratings</option>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} stars
              </option>
            ))}
          </Select>
        </div>
      </div>
      <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-3">
          {rows.slice((current - 1) * 5, current * 5).map((r) => (
            <ReviewCard
              key={r.id}
              review={r}
              selected={r.id === review?.id}
              onSelect={() => setSelected(r.id)}
            />
          ))}
          {!rows.length && (
            <EmptyState title={`No ${tab.toLowerCase()} reviews.`} />
          )}
          <Pagination
            count={rows.length}
            page={current}
            size={5}
            onChange={setPage}
          />
        </div>
        {review && <ReviewDetails key={review.id} review={review} />}
      </div>
    </>
  );
}
