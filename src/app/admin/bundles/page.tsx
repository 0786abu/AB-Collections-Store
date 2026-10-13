import { Suspense } from "react";
import type { Metadata } from "next";
import BundlesPage from "@/components/admin/bundles/BundlesPage";
export const metadata: Metadata = { title: "Bundles" };
export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-[22px] bg-[#f8f4eb]" />
      }
    >
      <BundlesPage />
    </Suspense>
  );
}
