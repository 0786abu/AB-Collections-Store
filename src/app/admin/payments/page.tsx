import { Suspense } from "react";
import type { Metadata } from "next";
import PaymentsPage from "@/components/admin/payments/PaymentsPage";
export const metadata: Metadata = { title: "Payments & delivery" };
export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-[22px] bg-[#f8f4eb]" />
      }
    >
      <PaymentsPage />
    </Suspense>
  );
}
