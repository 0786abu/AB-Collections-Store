import { notFound } from 'next/navigation';
import { products, getProduct } from '@/data/products';
import ProductGallery from '@/components/product/ProductGallery';
import ProductPurchase from '@/components/product/ProductPurchase';
import ProductInformation from '@/components/product/ProductInformation';
import SetupBundle from '@/components/product/SetupBundle';
import ReviewsSection from '@/components/product/ReviewsSection';
import RelatedProducts from '@/components/product/RelatedProducts';
import Breadcrumbs from '@/components/ui/Breadcrumbs';
export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = getProduct(slug);
  return { title: p?.name ?? 'Product', description: p?.description };
}
export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = getProduct(slug);
  if (!p) notFound();
  return (
    <div className="container">
      <Breadcrumbs
        items={[
          { label: 'Shop', href: '/shop' },
          { label: p.category, href: `/shop?category=${encodeURIComponent(p.category)}` },
          { label: p.shortName },
        ]}
      />
      <div className="grid md:grid-cols-2 gap-6 lg:gap-8 mt-6">
        <ProductGallery product={p} />
        <ProductPurchase product={p} />
      </div>
      <ProductInformation product={p} />
      <SetupBundle product={p} />
      {/* <ReviewsSection product={p} /> */}
      <RelatedProducts product={p} />
    </div>
  );
}
