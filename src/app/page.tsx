import HeroSection from '@/components/home/HeroSection';
import ShoppingInfo from '@/components/home/ShoppingInfo';
import CategoriesSection from '@/components/home/CategoriesSection';
import NewArrivalsSection from '@/components/home/NewArrivalsSection';
import BestSellersSection from '@/components/home/BestSellersSection';
import PremiumSection from '@/components/home/PremiumSection';
import BundlePreviewSection from '@/components/home/BundlePreviewSection';
import CuratedPackagesSection from '@/components/home/CuratedPackagesSection';
import OffersSection from '@/components/home/OffersSection';
import HelpSection from '@/components/home/HelpSection';
import Newsletter from '@/components/layout/Newsletter';
export default function HomePage() {
  return (
    <>
      <HeroSection />
      <ShoppingInfo />
      <CategoriesSection />
      <NewArrivalsSection />
      <BestSellersSection />
      <PremiumSection />
      <BundlePreviewSection />
      <CuratedPackagesSection />
      <OffersSection />
      <HelpSection />
      <div className="container">
        <Newsletter wide />
      </div>
    </>
  );
}
