import type { Metadata } from "next";
import OrderDetailPage from "@/components/admin/orders/OrderDetailPage";
export const metadata: Metadata = { title: "Order details" };
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <OrderDetailPage key={id} id={id} />;
}
