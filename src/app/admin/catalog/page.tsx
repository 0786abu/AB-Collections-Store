import { Suspense } from "react";
import type { Metadata } from "next";
import CatalogPage from "@/components/admin/catalog/CatalogPage";
export const metadata: Metadata = { title: "Categories & brands" };
export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-[22px] bg-[#f8f4eb]" />
      }
    >
      <CatalogPage />
    </Suspense>
  );
}
