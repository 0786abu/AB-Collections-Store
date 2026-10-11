import OrdersView from '@/components/account/OrdersView';
export const metadata = { title: 'My orders' };
export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  return <OrdersView initialStatus={params.status === 'active' ? 'Active' : 'All orders'} />;
}
