'use client';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { LuArrowRight } from 'react-icons/lu';
import { useAppDispatch } from '@/redux/hooks';
import { StartBundle } from '@/redux/actions/bundleActions';
import SectionHeading from '../ui/SectionHeading';
import Button from '../ui/Button';
export default function CuratedPackagesSection() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  return (
    <section className="container section">
      <SectionHeading eyebrow="Curated packages" title="Already paired. Ready to go." />
      <div className="grid md:grid-cols-2 gap-4">
        {[
          {
            name: 'The charging duo',
            text: 'A perfect pair for your daily charging needs.',
            ids: ['p005', 'p009'],
          },
          {
            name: 'The everyday essentials',
            text: 'Protection, power and more. All in one bundle.',
            ids: ['p001', 'p002', 'p006'],
          },
        ].map((p, i) => (
          <div key={p.name} className="soft-panel overflow-hidden grid grid-cols-2 min-h-[200px]">
            <div className="relative">
              <Image
                src={
                  i === 0 ? '/images/editorial/bundle.webp' : '/images/editorial/hero-charger.webp'
                }
                alt={p.name}
                fill
                sizes="350px"
                className="object-cover object-right"
                quality={90}
              />
            </div>
            <div className="p-6">
              <span className="eyebrow text-[8px]!">Curated bundle</span>
              <h3 className="text-xl!">{p.name}</h3>
              <p className="text-xs muted mt-2 mb-4">{p.text}</p>
              <Button
              className='mt-2'
                size="small"
                onClick={() => {
                  dispatch(StartBundle(p.ids));
                  router.push('/build-a-bundle');
                }}
              >
                Explore bundle <LuArrowRight size={13} />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
