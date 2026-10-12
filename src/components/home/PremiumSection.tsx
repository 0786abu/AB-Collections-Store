import Image from 'next/image';
import { LuArrowRight } from 'react-icons/lu';
import { products } from '@/data/products';
import SectionHeading from '../ui/SectionHeading';
import Button from '../ui/Button';
export default function PremiumSection() {
  const baseus = products.find((p) => p.id === 'p004')!;
  return (
    <section className="container section">
      <SectionHeading eyebrow="Top of the line" title="For those who want more." />
      <div className="grid md:grid-cols-[1.35fr_1fr] gap-4">
        <div className="relative overflow-hidden rounded-2xl bg-[#222527] min-h-[310px]">
          <Image
            src={baseus.images[4]}
            alt={baseus.name}
            fill
            sizes="(max-width:767px) 100vw, 700px"
            quality={95}
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent" />
          <div className="relative z-10 p-8 max-w-[290px] text-white">
            <span className="eyebrow text-[#dec291]!">Premium picks</span>
            <h2 className="text-[31px]!">
              Power, beautifully <span className="text-[#e4c287]">engineered.</span>
            </h2>
            <p className="text-sm mt-4 mb-5 text-white/60 font-[400] font-sans">
              Baseus EnerGeek GR11
              <br />
              Retractable USB-C cable.
            </p>
            <Button className='mt-2' href={`/product/${baseus.slug}`} size="small">
              Explore premium <LuArrowRight size={15} />
            </Button>
          </div>
        </div>
        <div className="grid gap-4">
          {['p005', 'p009'].map((id) => {
            const p = products.find((p) => p.id === id)!;
            return (
              <div
                key={id}
                className="soft-panel relative overflow-hidden flex items-center min-h-[145px]"
              >
                <div className="p-6 z-10 relative w-[56%]">
                  <h3 className="text-sm!">{p.name}</h3>
                  <p className="muted text-[11px] my-2">
                    {id === 'p005' ? 'Clean, compact power.' : 'Built for everyday connection.'}
                  </p>
                  <Button href={`/product/${p.slug}`} className='mt-2' size="small">
                    Shop now <LuArrowRight size={12} />
                  </Button>
                </div>
                <Image
                  src={p.images[0]}
                  alt={p.name}
                  fill
                  sizes="500px"
                  className="object-cover object-right opacity-90"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#faf8f4] via-[#faf8f4]/80 to-transparent" />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
