import Image from 'next/image';
import { LuArrowRight } from 'react-icons/lu';
import Button from '../ui/Button';
export default function BundleBanner({
  title = 'Make it a bundle.',
  subtitle = 'Save up to 20%.',
  tiers = false,
}: {
  title?: string;
  subtitle?: string;
  tiers?: boolean;
}) {
  return (
    <section className="bundle-banner">
      <Image
        src="/images/editorial/bundle.webp"
        alt="Charger and cable on an ivory stone stage"
        fill
        sizes="(max-width:767px) 100vw, 1300px"
        className="banner-art"
        quality={90}
      />
      <div>
        <span className="eyebrow">Bundle & save</span>
        <h2>
          {title}
          <br />
          <span className="gold-text">{subtitle}</span>
        </h2>
        <p className="muted text-xs mt-2">
          Pick 2–5 eligible products. Your savings grow with every pick.
        </p>
        {tiers && (
          <div className="flex flex-wrap gap-2 mt-3">
            {[5, 10, 15, 20].map((p, i) => (
              <span className="pill" key={p}>
                {i + 2} products · <b className="gold-text">{p}%</b>
              </span>
            ))}
          </div>
        )}
      </div>
      <Button href="/build-a-bundle" variant="gold">
        Build your bundle <LuArrowRight />
      </Button>
    </section>
  );
}
