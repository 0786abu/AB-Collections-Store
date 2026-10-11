'use client';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import { LuArrowLeft, LuArrowRight, LuPause, LuPlay } from 'react-icons/lu';
import { products } from '@/data/products';
import { money, salePercent } from '@/lib/money';
import Button from '../ui/Button';
import IconButton from '../ui/IconButton';
const slides = [
  {
    id: 'p004',
    image: '/images/editorial/hero-baseus.webp',
    eyebrow: 'The premium pick',
    line1: 'Power that',
    line2: 'keeps up',
    accent: 'with you.',
    description: 'Retractable USB-C cable. A cleaner everyday carry.',
    category: 'Power banks',
  },
  {
    id: 'p001',
    image: '/images/editorial/hero-charger.webp',
    eyebrow: 'Small. Capable. Considered.',
    line1: 'Compact power.',
    line2: 'A bigger',
    accent: 'everyday.',
    description: '30W dual-port charging, in one compact design.',
    category: 'Chargers',
  },
  {
    id: 'p002',
    image: '/images/editorial/bundle.webp',
    eyebrow: 'Your everyday connection',
    line1: 'A little upgrade.',
    line2: 'A better',
    accent: 'connection.',
    description: 'A braided cable made for your daily setup.',
    category: 'Cables',
  },
];
export default function HeroSection() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hover, setHover] = useState(false);
  useEffect(() => {
    if (paused || hover || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % slides.length), 6500);
    return () => clearInterval(timer);
  }, [paused, hover]);
  const s = slides[index];
  const p = products.find((p) => p.id === s.id)!;
  return (
    <section
      className="hero"
      aria-roledescription="carousel"
      aria-label="Featured products"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <div className="hero-picture-container">
        <Image
          key={s.image}
          src={s.image}
          alt={`${p.name} on an ivory stone pedestal`}
          fill
          priority
          quality={95}
          sizes="100vw"
          className="hero-picture"
        />
      </div>
      <div className="container">
        <div className="hero-copy">
          <span className="eyebrow">{s.eyebrow}</span>
          <h1>
            {s.line1}
            <br />
            {s.line2}
            <br />
            <span className="text-gradient">{s.accent}</span>
          </h1>
          <h2 className="text-base! font-extrabold mt-5 tracking-tight">{p.name}</h2>
          <p className="text-xs muted mt-1 max-w-sm">{s.description}</p>
          {p.condition === 'Pre-owned' && <span className="pill mt-3 text-[10px]!">Pre-owned</span>}
          <div className="flex items-center gap-3 mt-4">
            <strong className="text-[22px] font-extrabold">{money(p.price)}</strong>
            {p.originalPrice && (
              <>
                <span className="text-xs line-through muted">{money(p.originalPrice)}</span>
                <span className="pill tinted">Save {salePercent(p.price, p.originalPrice)}%</span>
              </>
            )}
          </div>
          <div className="flex flex-wrap gap-3 mt-5">
            <Button href={`/product/${p.slug}`} variant="gold">
              Shop this product <LuArrowRight />
            </Button>
            <Button href={`/shop?category=${encodeURIComponent(s.category)}`}>
              Explore {s.category.toLowerCase()}
            </Button>
          </div>
          <div className="flex items-center gap-4 mt-8">
            <IconButton
              label="Previous featured product"
              small
              onClick={() => setIndex((i) => (i + slides.length - 1) % slides.length)}
            >
              <LuArrowLeft size={14} />
            </IconButton>
            <span className="text-[10px] font-bold">0{index + 1} / 03</span>
            <div className="flex gap-1.5">
              {slides.map((_, i) => (
                <button
                  key={i}
                  className={`h-1 w-8 rounded-full ${i === index ? 'bg-ink' : 'bg-stone-300'}`}
                  aria-label={`Show featured product ${i + 1}`}
                  aria-pressed={i === index}
                  onClick={() => setIndex(i)}
                />
              ))}
            </div>
            <IconButton
              small
              label={paused ? 'Play slideshow' : 'Pause slideshow'}
              onClick={() => setPaused(!paused)}
            >
              {paused ? <LuPlay size={12} /> : <LuPause size={12} />}
            </IconButton>
          </div>
        </div>
      </div>
      <div className="hero-thumbnails">
        {slides.map((slide, i) => (
          <button
            key={slide.id}
            aria-label={`Show ${products.find((p) => p.id === slide.id)?.name}`}
            aria-pressed={index === i}
            className={`hero-thumb ${i === index ? 'active' : ''}`}
            onClick={() => setIndex(i)}
          >
            <Image
              src={products.find((p) => p.id === slide.id)!.images[0]}
              alt=""
              fill
              sizes="74px"
            />
          </button>
        ))}
      </div>
    </section>
  );
}
