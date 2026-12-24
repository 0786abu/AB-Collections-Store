import Breadcrumbs from '@/components/ui/Breadcrumbs';
import AboutHero from '@/components/about/AboutHero';
import OurPurpose from '@/components/about/OurPurpose';
import OurRange from '@/components/about/OurRange';
import OurPrinciples from '@/components/about/OurPrinciples';
export const metadata = { title: 'Our story' };
export default function AboutPage() {
  return (
    <div className="site-container">
      <Breadcrumbs items={[{ label: 'About us' }]} />
      <AboutHero />
      <OurPurpose />
      <OurRange />
      <OurPrinciples />
    </div>
  );
}
