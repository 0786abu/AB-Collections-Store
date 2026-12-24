import Breadcrumbs from '@/components/ui/Breadcrumbs';
import ShopProductSkeleton from '@/components/shop/ShopProductSkeleton';

export default function ShopLoading() {
  return (
    <div className="site-container">
      <Breadcrumbs items={[{ label: 'Shop' }]} />
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <div className="page-heading space-y-4">
          <div className="h-12 w-4/5 rounded-xl bg-pearl sm:w-3/5" />
          <div className="h-5 w-5/6 rounded-lg bg-pearl sm:w-1/2" />
        </div>
        <div className="mb-6 hidden grid-cols-6 gap-3 lg:grid">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="h-12 rounded-full bg-pearl" />
          ))}
        </div>
        <div className="mb-5 h-24 rounded-xl bg-pearl lg:h-20" />
      </div>
      <ShopProductSkeleton />
    </div>
  );
}
