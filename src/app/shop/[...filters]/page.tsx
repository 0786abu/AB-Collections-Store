import { notFound, redirect } from 'next/navigation';
import ShopView from '@/components/shop/ShopView';
import { buildShopUrl, type ShopSearchParams } from '@/components/shop/shopFilters';

import { getCachedShopProducts } from '@/backend/products';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Shop' };

export default async function FilteredShopPage({
  params,
  searchParams,
}: {
  params: Promise<{ filters: string[] }>;
  searchParams: Promise<ShopSearchParams>;
}) {
  const [{ filters }, search] = await Promise.all([params, searchParams]);
  const selection = await getCachedShopProducts(filters, search);
  if (!selection) notFound();

  const canonical = buildShopUrl(selection);
  if (canonical.split('?')[0] !== `/shop/${filters.join('/')}`) redirect(canonical);

  return <ShopView {...selection} />;
}
