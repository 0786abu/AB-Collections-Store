import HeroSection from '@/components/home/HeroSection';
import ShoppingInfo from '@/components/home/ShoppingInfo';
import CategoriesSection from '@/components/home/CategoriesSection';
import NewArrivalsSection from '@/components/home/NewArrivalsSection';
import BestSellersSection from '@/components/home/BestSellersSection';
import PremiumSection from '@/components/home/PremiumSection';
import BundlePreviewSection from '@/components/home/BundlePreviewSection';
import OffersSection from '@/components/home/OffersSection';
import HelpSection from '@/components/home/HelpSection';
import Newsletter from '@/components/layout/Newsletter';
import { Suspense } from 'react';
import {
  HomeProductsSkeleton,
  PremiumProductsSkeleton,
} from '@/components/home/HomeProductsSkeleton';

export const dynamic = 'force-dynamic';

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const bestCategory =
    typeof params.bestCategory === 'string' &&
    ['charging', 'protection', 'audio'].includes(params.bestCategory)
      ? params.bestCategory
      : 'all';
  return (
    <>
      <HeroSection />
      <ShoppingInfo />
      <Suspense
        fallback={
          <section className="site-container section" role="status" aria-label="Loading categories">
            <div className="category-grid motion-safe:animate-pulse">
              {Array.from({ length: 6 }, (_, index) => (
                <div key={index} className="aspect-square rounded-2xl bg-[#f1ece4]" />
              ))}
            </div>
          </section>
        }
      >
        <CategoriesSection />
      </Suspense>
      <Suspense fallback={<HomeProductsSkeleton label="Loading new arrivals…" />}>
        <NewArrivalsSection />
      </Suspense>
      <Suspense
        key={bestCategory}
        fallback={<HomeProductsSkeleton label="Loading best sellers…" />}
      >
        <BestSellersSection category={bestCategory} />
      </Suspense>
      <Suspense fallback={<PremiumProductsSkeleton />}>
        <PremiumSection />
      </Suspense>
      <BundlePreviewSection />
      <OffersSection />
      <HelpSection />
      <div className="site-container">
        <Newsletter wide />
      </div>
    </>
  );
}
