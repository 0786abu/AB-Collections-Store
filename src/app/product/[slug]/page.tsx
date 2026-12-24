import { notFound } from 'next/navigation';
import { getProductDetail, getPublicProduct } from '@/backend/products';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
import ProductGallery from '@/components/product/ProductGallery';
import ProductPurchase from '@/components/product/ProductPurchase';
import ProductInformation from '@/components/product/ProductInformation';
import SetupBundle from '@/components/product/SetupBundle';
import RelatedProducts from '@/components/product/RelatedProducts';
import Breadcrumbs from '@/components/ui/Breadcrumbs';
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getPublicProduct(slug);
  return { title: p?.name ?? 'Product', description: p?.description };
}
export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const detail = await getProductDetail(slug);
  if (!detail) notFound();
  const { product: p, partner, relatedProducts } = detail;
  return (
    <div className="site-container">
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
      <SetupBundle product={p} partner={partner} />
      <RelatedProducts products={relatedProducts} />
    </div>
  );
}
