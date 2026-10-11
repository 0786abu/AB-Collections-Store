import OrderDetailView from '@/components/account/OrderDetailView';
export const metadata = { title: 'Order details' };
export default async function DetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OrderDetailView id={id} />;
}
