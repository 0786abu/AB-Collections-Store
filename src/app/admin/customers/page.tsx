import { Suspense } from "react";
import type { Metadata } from "next";
import CustomersPage from "@/components/admin/customers/CustomersPage";
export const metadata: Metadata = { title: "Customers" };
export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-[22px] bg-[#f8f4eb]" />
      }
    >
      <CustomersPage />
    </Suspense>
  );
}
