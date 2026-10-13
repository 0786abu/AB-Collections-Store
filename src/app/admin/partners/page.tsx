import { Suspense } from "react";
import type { Metadata } from "next";
import PartnerProductsPage from "@/components/admin/recommendations/PartnerProductsPage";
export const metadata: Metadata = { title: "Partner products" };
export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-[22px] bg-[#f8f4eb]" />
      }
    >
      <PartnerProductsPage />
    </Suspense>
  );
}
