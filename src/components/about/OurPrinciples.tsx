import {
  LuFileText,
  LuSmartphone,
  LuPackage,
  LuMessagesSquare,
  LuArrowRight,
} from 'react-icons/lu';
import SectionHeading from '../ui/SectionHeading';
import BundleBanner from '../shared/BundleBanner';
import Button from '../ui/Button';
export default function OurPrinciples() {
  return (
    <section className="section">
      <SectionHeading eyebrow="Our principles" title="A better way to choose." />
      <div className="grid md:grid-cols-3 gap-6 mb-8">
        {[
          {
            title: 'Clear product details.',
            text: 'Check the specs and condition before you choose.',
            icon: LuFileText,
          },
          {
            title: 'Compatibility first.',
            text: 'Start with your device, ports and everyday needs.',
            icon: LuSmartphone,
          },
          {
            title: 'Build your setup, your way.',
            text: 'Pick the accessories that work for you.',
            icon: LuPackage,
          },
        ].map((i, n) => (
          <div
            key={i.title}
            className={`flex gap-5 ${n ? 'md:border-l md:pl-6 border-stone-200' : ''}`}
          >
            <span className="icon-button gold-text w-14! h-14!">
              <i.icon size={29} />
            </span>
            <div>
              <span className="text-[10px] gold-text font-bold">0{n + 1}</span>
              <h3 className="text-base! mt-1">{i.title}</h3>
              <p className="text-xs muted mt-2">{i.text}</p>
            </div>
          </div>
        ))}
      </div>
      <BundleBanner title="Your essentials." subtitle="One smarter bundle." tiers />
      <div className="soft-panel p-5 flex flex-wrap gap-5 items-center mt-4">
        <LuMessagesSquare size={32} />
        <b className="text-xl font-extrabold">Not sure what fits?</b>
        <p className="muted text-xs flex-1">
          Tell us about your device and the accessory you need.
        </p>
        <Button href="/contact" variant="gold" size="small">
          Contact us <LuArrowRight size={15} />
        </Button>
      </div>
    </section>
  );
}
