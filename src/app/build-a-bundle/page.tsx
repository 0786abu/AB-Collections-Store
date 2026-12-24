import BundleBuilder from '@/components/bundle/BundleBuilder';
import type { Product } from '@/types';
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const metadata = { title: 'Build a bundle' };
export default async function BundlePage() {
  try {
    if (!process.env.APP_ORIGIN) throw new Error('APP_ORIGIN is required');
    const response = await fetch(new URL('/api/products/bundle-eligible', process.env.APP_ORIGIN), {
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error('Bundle products unavailable');
    const data: { products: Product[] } = await response.json();
    if (!Array.isArray(data.products)) throw new Error('Invalid bundle products');
    return <BundleBuilder products={data.products} />;
  } catch {
    return (
      <section className="site-container section">
        <h1>Build a bundle</h1>
        <p role="alert">
          Bundle products are temporarily unavailable. Please refresh to try again.
        </p>
      </section>
    );
  }
}
