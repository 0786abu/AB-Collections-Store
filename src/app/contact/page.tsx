import Breadcrumbs from '@/components/ui/Breadcrumbs';
import ContactIntro from '@/components/contact/ContactIntro';
import ContactForm from '@/components/contact/ContactForm';
import ContactFaq from '@/components/contact/ContactFaq';
export const metadata = { title: 'Contact us' };
export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  return (
    <div className="site-container">
      <Breadcrumbs items={[{ label: 'Contact us' }]} />
      <div className="grid lg:grid-cols-[.9fr_1.5fr] gap-8 mt-7">
        <ContactIntro />
        <ContactForm reference={params.order} />
      </div>
      <ContactFaq />
    </div>
  );
}
