import { Suspense } from "react";
import type { Metadata } from "next";
import OrdersPage from "@/components/admin/orders/OrdersPage";
export const metadata: Metadata = { title: "Orders" };
export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-[22px] bg-[#f8f4eb]" />
      }
    >
      <OrdersPage />
    </Suspense>
  );
}
