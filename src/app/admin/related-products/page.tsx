import { Suspense } from "react";
import type { Metadata } from "next";
import RelatedProductsPage from "@/components/admin/recommendations/RelatedProductsPage";
export const metadata: Metadata = { title: "Related products" };
export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-[22px] bg-[#f8f4eb]" />
      }
    >
      <RelatedProductsPage />
    </Suspense>
  );
}
