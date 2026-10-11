import ShopView from '@/components/shop/ShopView';
export const metadata = { title: 'Shop' };
export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return (
    <ShopView
      category={typeof params.category === 'string' ? params.category : 'All'}
      collection={typeof params.collection === 'string' ? params.collection : ''}
      deals={params.deals === 'true'}
    />
  );
}
