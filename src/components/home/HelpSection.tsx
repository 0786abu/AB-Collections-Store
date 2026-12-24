import Image from 'next/image';
import { LuArrowRight } from 'react-icons/lu';
import Faq from '../shared/Faq';
import Button from '../ui/Button';
export default function HelpSection() {
  return (
    <section className="site-container section pt-0!">
      <div className="grid md:grid-cols-2 gap-6">
        <div className="relative min-h-[300px] rounded-2xl overflow-hidden">
          <Image
            src="/images/editorial/bundle.webp"
            alt="Everyday charging and protection essentials on a stone desk"
            fill
            sizes="(max-width:767px) 100vw, 630px"
            quality={90}
            className="object-cover object-right"
          />
        </div>
        <div className="flex flex-col justify-center">
          <h2 className="text-[29px]!">
            The right accessory starts
            <br />
            with the right fit.
          </h2>
          <p className="muted text-xs mt-3! mb-4!">
            Find the cable, charger or case that works with your device.
          </p>
          <div className="mb-5">
            <Button href="/contact" className='mt-2' variant="gold" size="small">
              Help me choose <LuArrowRight size={13} />
            </Button>
          </div>
          <Faq />
        </div>
      </div>
    </section>
  );
}
