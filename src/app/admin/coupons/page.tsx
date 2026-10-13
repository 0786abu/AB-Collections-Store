import { Suspense } from "react";
import type { Metadata } from "next";
import CouponsPage from "@/components/admin/coupons/CouponsPage";
export const metadata: Metadata = { title: "Coupons" };
export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-[22px] bg-[#f8f4eb]" />
      }
    >
      <CouponsPage />
    </Suspense>
  );
}
