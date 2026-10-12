import Faq from '../shared/Faq';
import { faqs } from '@/data/faq';
export default function ContactFaq() {
  return (
    <section className="soft-panel grid md:grid-cols-[.8fr_1.2fr] gap-6 p-6 sm:p-8 mt-8">
      <div>
        <span className="eyebrow">Quick help</span>
        <h2>
          A quick answer
          <br />
          might help.
        </h2>
        <p className="muted text-xs mt-3!">
          Find answers to common questions about products, orders and bundles.
        </p>
      </div>
      <Faq items={[faqs[3], faqs[0], faqs[4]]} />
    </section>
  );
}
