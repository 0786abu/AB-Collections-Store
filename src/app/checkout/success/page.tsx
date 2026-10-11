import OrderConfirmation from '@/components/checkout/OrderConfirmation';
export const metadata = { title: 'Order saved' };
export default async function SuccessPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  return <OrderConfirmation orderId={params.order ?? ''} />;
}
