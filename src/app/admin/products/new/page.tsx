import { Suspense } from "react";
import type { Metadata } from "next";
import ProductEditor from "@/components/admin/products/ProductEditor";
export const metadata: Metadata = { title: "Add product" };
export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-[22px] bg-[#f8f4eb]" />
      }
    >
      <ProductEditor />
    </Suspense>
  );
}
