import ShopView from '@/components/shop/ShopView';
import { notFound } from 'next/navigation';
import { type ShopSearchParams } from '@/components/shop/shopFilters';
import { getCachedShopProducts } from '@/backend/products';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Shop' };
export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<ShopSearchParams>;
}) {
  const selection = await getCachedShopProducts([], await searchParams);
  if (!selection) notFound();
  return <ShopView {...selection} />;
}
