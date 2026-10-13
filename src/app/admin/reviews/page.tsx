import { Suspense } from "react";
import type { Metadata } from "next";
import ReviewsPage from "@/components/admin/reviews/ReviewsPage";
export const metadata: Metadata = { title: "Reviews" };
export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-[22px] bg-[#f8f4eb]" />
      }
    >
      <ReviewsPage />
    </Suspense>
  );
}
