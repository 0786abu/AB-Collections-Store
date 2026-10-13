import { Suspense } from "react";
import type { Metadata } from "next";
import AdminProfilePage from "@/components/admin/profile/AdminProfilePage";
export const metadata: Metadata = { title: "My profile" };
export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-[22px] bg-[#f8f4eb]" />
      }
    >
      <AdminProfilePage />
    </Suspense>
  );
}
