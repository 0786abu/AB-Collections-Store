import { Suspense } from "react";
import type { Metadata } from "next";
import ProductsPage from "@/components/admin/products/ProductsPage";
export const metadata: Metadata = { title: "Products" };
export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-[22px] bg-[#f8f4eb]" />
      }
    >
      <ProductsPage />
    </Suspense>
  );
}
