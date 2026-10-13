import ProductDetailPage from "@/components/admin/products/detail/ProductDetailPage";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Product details",
};

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <ProductDetailPage key={id} id={id} />;
}