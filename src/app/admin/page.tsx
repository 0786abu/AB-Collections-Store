import { Suspense } from "react";
import type { Metadata } from "next";
import DashboardOverview from "@/components/admin/dashboard/DashboardOverview";
export const metadata: Metadata = { title: "Admin overview" };
export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-[22px] bg-[#f8f4eb]" />
      }
    >
      <DashboardOverview />
    </Suspense>
  );
}
