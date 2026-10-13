import { Suspense } from "react";
import type { Metadata } from "next";
import InventoryPage from "@/components/admin/inventory/InventoryPage";
export const metadata: Metadata = { title: "Inventory" };
export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-[22px] bg-[#f8f4eb]" />
      }
    >
      <InventoryPage />
    </Suspense>
  );
}
