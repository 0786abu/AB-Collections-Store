import Image from 'next/image';
import { LuPackage, LuSmartphone, LuShoppingBag, LuArrowRight } from 'react-icons/lu';
import Button from '../ui/Button';
export default function ContactIntro() {
  return (
    <section>
      <span className="eyebrow">Contact AB Collections</span>
      <h1 className="text-[43px]! lg:text-[52px]!">
        Let’s find the
        <br />
        <span className="gold-text">right answer.</span>
      </h1>
      <p className="muted text-sm mt-4 mb-7">
        Ask about an accessory, an order or your next bundle.
      </p>
      <div className="space-y-5">
        {[
          {
            title: 'Help with an order',
            text: 'Include your order reference when you write.',
            icon: LuPackage,
          },
          {
            title: 'Find the right fit',
            text: 'Tell us your device model and what you need.',
            icon: LuSmartphone,
          },
          {
            title: 'Bundles & general questions',
            text: 'Ask about building your everyday setup.',
            icon: LuShoppingBag,
          },
        ].map((t, i) => (
          <div className={`flex items-center gap-5 ${i ? 'divider pt-5' : ''}`} key={t.title}>
            <span className="icon-button w-16! h-16! gold-text">
              <t.icon size={30} />
            </span>
            <div>
              <h3 className="text-xl!">{t.title}</h3>
              <p className="muted text-xs mt-2 max-w-[240px]">{t.text}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-7">
        <Button href="/account/orders">
          View my orders <LuArrowRight size={16} />
        </Button>
      </div>
      <div className="relative overflow-hidden min-h-[230px] mt-5 rounded-2xl">
        <Image
          src="/images/editorial/bundle.webp"
          alt="A white charger and black braided cable on a cream stone stage"
          fill
          sizes="430px"
          quality={90}
          className="object-cover object-right"
        />
      </div>
    </section>
  );
}
