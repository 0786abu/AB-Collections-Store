import Breadcrumbs from '@/components/ui/Breadcrumbs';
import Faq from '@/components/shared/Faq';
import Button from '@/components/ui/Button';
import { faqs } from '@/data/faq';
export const metadata = { title: 'A little help' };
export default function HelpPage() {
  return (
    <div className="site-container">
      <Breadcrumbs items={[{ label: 'Help & FAQs' }]} />
      <div className="max-w-[800px] mx-auto">
        <div className="page-heading">
          <span className="eyebrow">A little help</span>
          <h1>
            The right answer.
            <br />
            <span className="gold-text">A better everyday.</span>
          </h1>
          <p>Find a quick answer about your accessories, bundles and orders.</p>
        </div>
        <Faq items={faqs} />
        <div className="soft-panel mt-6 p-6 flex flex-wrap justify-between gap-4 items-center">
          <h3 className="text-xl!">Still choosing?</h3>
          <Button variant="gold" href="/contact">
            Let’s find the right fit →
          </Button>
        </div>
      </div>
    </div>
  );
}
