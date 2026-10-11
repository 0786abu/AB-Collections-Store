'use client';

import {
  useEffect,
  useState,
  type ReactNode,
  type CSSProperties,
} from 'react';

import Image from 'next/image';
import Link from 'next/link';

import {
  AnimatePresence,
  LazyMotion,
  domAnimation,
  m,
  useReducedMotion,
} from 'framer-motion';

import {
  LuArrowLeft,
  LuArrowRight,
  LuPause,
  LuPlay,
  LuZap,
} from 'react-icons/lu';

import { products } from '@/data/products';
import { money, salePercent } from '@/lib/money';

const SLIDE_DURATION = 6500;

const EASE: [number, number, number, number] = [
  0.22, 1, 0.36, 1,
];

const MotionLink = m.create(Link);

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
].flatMap((slide) => {
  const product = products.find((item) => item.id === slide.id);

  return product ? [{ ...slide, product }] : [];
});

// Left, top and bottom fade on the actual image box.
const imageMask: CSSProperties = {
  WebkitMaskImage:
    'linear-gradient(to right, transparent 0%, #000 44%), linear-gradient(to bottom, transparent 0%, #000 8%, #000 88%, transparent 100%)',
  maskImage:
    'linear-gradient(to right, transparent 0%, #000 44%), linear-gradient(to bottom, transparent 0%, #000 8%, #000 88%, transparent 100%)',
  WebkitMaskComposite: 'source-in',
  maskComposite: 'intersect',
};

const controlClass = `
  grid size-11 shrink-0 place-items-center
  rounded-full border border-[#e9e4dc]
  bg-gradient-to-br from-white to-[#f5f2ed]
  text-[#38332d]
  shadow-[5px_5px_14px_#ded8cf66,-5px_-5px_14px_#ffffff]
  transition-[box-shadow,color] duration-300
  hover:text-[#956729]
  hover:shadow-[7px_7px_18px_#ded8cf88,-5px_-5px_14px_#ffffff]
  motion-reduce:transition-none
`;

function Reveal({
  children,
  delay = 0,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const reducedMotion = useReducedMotion();

  return (
    <m.div
      className={className}
      initial={
        reducedMotion
          ? false
          : { opacity: 0, y: 18 }
      }
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: reducedMotion ? 0 : 0.65,
        delay: reducedMotion ? 0 : delay / 1000,
        ease: EASE,
      }}
    >
      {children}
    </m.div>
  );
}

export default function HeroSection() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const [pageHidden, setPageHidden] = useState(false);

  const reducedMotion = useReducedMotion() ?? false;

  useEffect(() => {
    const updateVisibility = () => {
      setPageHidden(document.hidden);
    };

    updateVisibility();

    document.addEventListener(
      'visibilitychange',
      updateVisibility,
    );

    return () => {
      document.removeEventListener(
        'visibilitychange',
        updateVisibility,
      );
    };
  }, []);

  useEffect(() => {
    if (
      paused ||
      hover ||
      reducedMotion ||
      pageHidden ||
      slides.length < 2
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      setIndex((current) => (current + 1) % slides.length);
    }, SLIDE_DURATION);

    return () => window.clearTimeout(timer);
  }, [index, paused, hover, reducedMotion, pageHidden]);

  const interaction = reducedMotion
    ? {}
    : {
        whileHover: { y: -3 },
        whileTap: { scale: 0.96 },
        transition: {
          type: 'spring' as const,
          stiffness: 380,
          damping: 28,
        },
      };

  const s = slides[index];

  if (!s) return null;

  const p = s.product;
  const discount = salePercent(p.price, p.originalPrice);

  const move = (direction: number) => {
    setIndex(
      (current) =>
        (current + direction + slides.length) % slides.length,
    );
  };

  return (
    <LazyMotion features={domAnimation} strict>
      <section
        aria-label="Featured products"
        aria-roledescription="carousel"
        className="
          relative isolate
          -mt-[var(--navbar-offset,0px)]
          overflow-hidden bg-white
          pt-[calc(var(--navbar-offset,104px)_+_12px)]
          text-[#171a20]
        "
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse') {
            setHover(true);
          }
        }}
        onPointerLeave={() => setHover(false)}
        onFocusCapture={(event) => {
          if (
            !(event.target as HTMLElement).closest(
              '[data-rotation-control]',
            )
          ) {
            setPaused(true);
          }
        }}
      >
        <div
          className="
            relative
            pl-5 sm:pl-8 lg:pl-12 xl:pl-16
          "
        >
          <div
            className="
              relative
              md:min-h-[640px]
              lg:min-h-[680px]
              xl:min-h-[700px]
            "
          >
            {/* Product content */}
            <div
              className="
                relative z-20 w-full pt-5
                md:w-[52%] md:pt-10 md:pb-28
                xl:w-[54%]
              "
              aria-live={paused ? 'polite' : 'off'}
            >
              <AnimatePresence mode="wait">
                <m.div
                  key={s.id}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`${index + 1} of ${slides.length}`}
                  initial={{ opacity: 1, y: 0 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{
                    opacity: 0,
                    y: reducedMotion ? 0 : -10,
                  }}
                  transition={{
                    duration: reducedMotion ? 0 : 0.16,
                    ease: EASE,
                  }}
                >
                  <Reveal>
                    <span
                      className="
                        inline-flex max-w-full
                        rounded-full bg-[#f7efe3]
                        px-4 py-2 text-[10px] font-bold
                        tracking-[0.18em] text-[#956729] uppercase
                        sm:px-5 sm:text-[11px]
                      "
                    >
                      {s.eyebrow}
                    </span>
                  </Reveal>

                  {/* Each headline line reveals independently. */}
                  <div className="mt-5 sm:mt-6">
                    <h1
                      className="
                        text-[clamp(2.4rem,9.7vw,3.8rem)]!
                        leading-[1.04]! font-extrabold!
                        tracking-[-0.065em]!
                        md:text-[clamp(2.65rem,5.4vw,4.75rem)]!
                        xl:text-[5rem]!
                      "
                    >
                      {[s.line1, s.line2, s.accent].map(
                        (line, lineIndex) => (
                          <span
                            key={lineIndex}
                            className="
                              -mb-[0.08em] block
                              overflow-hidden pb-[0.08em]
                            "
                          >
                            <m.span
                              className="block"
                              initial={
                                reducedMotion
                                  ? false
                                  : {
                                      y: '110%',
                                      opacity: 0,
                                    }
                              }
                              animate={{
                                y: '0%',
                                opacity: 1,
                              }}
                              transition={{
                                duration: reducedMotion ? 0 : 0.75,
                                delay: reducedMotion
                                  ? 0
                                  : 0.07 + lineIndex * 0.08,
                                ease: EASE,
                              }}
                            >
                              {line}
                            </m.span>
                          </span>
                        ),
                      )}
                    </h1>
                  </div>

                  <Reveal
                    delay={140}
                    className="mt-5 max-w-[420px]"
                  >
                    <p
                      className="
                        text-sm leading-relaxed text-[#777b83]
                        sm:text-base lg:text-lg
                      "
                    >
                      {s.description}
                    </p>
                  </Reveal>

                  <Reveal delay={210} className="mt-7 sm:mt-8">
                    <div
                      className="
                        flex flex-wrap items-center
                        gap-x-3 gap-y-2
                      "
                    >
                      <h2
                        className="
                          max-w-[430px]
                          text-base! leading-snug! font-semibold!
                          tracking-[-0.025em]! lg:text-xl!
                        "
                      >
                        {p.name}
                      </h2>

                      {p.condition === 'Pre-owned' && (
                        <span
                          className="
                            rounded-full border border-[#e6d8bf]
                            bg-[#faf4e9] px-2.5 py-1
                            text-[10px] font-semibold text-[#8e6b35]
                          "
                        >
                          Pre-owned
                        </span>
                      )}
                    </div>

                    <div
                      className="
                        mt-2 flex flex-wrap items-center
                        gap-x-3 gap-y-2
                      "
                    >
                      <strong
                        className="
                          text-[32px] leading-tight font-extrabold
                          tracking-[-0.045em] text-[#956729]
                          sm:text-[38px] lg:text-[44px]
                        "
                      >
                        {money(p.price)}
                      </strong>

                      {discount > 0 && p.originalPrice && (
                        <>
                          <span
                            className="
                              text-sm text-[#91949b]
                              line-through decoration-1
                              lg:text-base
                            "
                          >
                            {money(p.originalPrice)}
                          </span>

                          <span
                            className="
                              rounded-full bg-[#f7ecdc]
                              px-3 py-1.5
                              text-[11px] font-bold text-[#946125]
                            "
                          >
                            {discount}% OFF
                          </span>
                        </>
                      )}
                    </div>
                  </Reveal>

                  <Reveal
                    delay={280}
                    className="
                      mt-6 flex flex-col gap-3
                      min-[380px]:flex-row
                      md:flex-col lg:flex-row
                    "
                  >
                    <MotionLink
                      {...interaction}
                      href={`/product/${p.slug}`}
                      className="
                        group inline-flex min-h-13
                        items-center justify-center gap-2
                        rounded-full border border-[#c39b62]
                        bg-gradient-to-br
                        from-[#c49a62] via-[#b38b4d] to-[#956729]
                        px-4 py-3.5 text-xs font-bold text-white
                        shadow-[inset_0_2px_2px_#ffffff70,0_9px_22px_#95672926]
                        transition-shadow duration-300
                        hover:shadow-[inset_0_2px_2px_#ffffff70,0_13px_28px_#95672940]
                        min-[380px]:flex-1
                        motion-reduce:transition-none
                        md:w-fit md:flex-none
                        lg:px-7 lg:text-[13px]
                      "
                    >
                      Shop this product

                      <LuArrowRight
                        aria-hidden="true"
                        className="
                          size-4 shrink-0
                          transition-transform duration-300
                          motion-safe:group-hover:translate-x-1
                        "
                      />
                    </MotionLink>

                    <MotionLink
                      {...interaction}
                      href={`/shop?category=${encodeURIComponent(
                        s.category,
                      )}`}
                      className="
                        inline-flex min-h-13
                        items-center justify-center
                        rounded-full border border-[#e8e3da]
                        bg-gradient-to-br from-white to-[#f7f4ef]
                        px-4 py-3.5 text-xs font-bold text-[#25282d]
                        shadow-[5px_5px_16px_#ded8cf55,-5px_-5px_14px_#ffffff]
                        transition-shadow duration-300
                        hover:shadow-[7px_7px_20px_#ded8cf88,-5px_-5px_14px_#ffffff]
                        min-[380px]:flex-1
                        motion-reduce:transition-none
                        md:w-fit md:flex-none
                        lg:px-7 lg:text-[13px]
                      "
                    >
                      Explore {s.category.toLowerCase()}
                    </MotionLink>
                  </Reveal>
                </m.div>
              </AnimatePresence>
            </div>

            {/* Responsive background artwork */}
            <div
              aria-hidden="true"
              className="
                pointer-events-none relative z-0
                -mx-5 mt-2 aspect-[1.05/1]
                sm:-mx-8
                md:absolute md:inset-0 md:m-0 md:aspect-auto
              "
            >
              <m.div
                style={imageMask}
                initial={
                  reducedMotion
                    ? false
                    : { opacity: 0, x: 16 }
                }
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  duration: reducedMotion ? 0 : 0.95,
                  ease: EASE,
                }}
                className="
                  absolute top-0 right-0
                  aspect-[3/2] w-[145%]
                  md:top-auto md:bottom-0
                  md:w-[115%] md:max-w-[1120px]
                  lg:w-[105%] xl:w-full
                "
              >
                {slides.map((slide, i) => (
                  <m.div
                    key={slide.id}
                    initial={false}
                    animate={{
                      opacity: i === index ? 1 : 0,
                      x:
                        reducedMotion || i === index
                          ? 0
                          : 20,
                      scale:
                        reducedMotion || i === index
                          ? 1
                          : 1.035,
                    }}
                    transition={{
                      duration: reducedMotion ? 0 : 0.85,
                      ease: EASE,
                    }}
                    className="absolute inset-0"
                  >
                    <Image
                      src={slide.image}
                      alt=""
                      fill
                      priority={i === 0}
                      loading={i === 0 ? undefined : 'eager'}
                      quality={95}
                      sizes="
                        (max-width: 767px) 145vw,
                        (max-width: 1100px) 115vw,
                        1120px
                      "
                      className="object-contain"
                    />
                  </m.div>
                ))}
              </m.div>

              {/* Product specification */}
              <div
                key={s.id}
                className="
                  absolute top-7 right-5 z-10 max-w-[72%]
                  sm:right-8 md:top-12 md:right-0
                "
              >
                <Reveal delay={350}>
                  <div
                    className="
                      inline-flex items-center gap-2
                      rounded-full border border-white/90
                      bg-white/75 py-2 pr-4 pl-2
                      shadow-[0_8px_30px_#77624812,inset_0_1px_0_#ffffff]
                      backdrop-blur-md
                    "
                  >
                    <span
                      className="
                        grid size-8 shrink-0 place-items-center
                        rounded-full bg-[#f7efe3] text-[#a77736]
                      "
                    >
                      <LuZap size={17} />
                    </span>

                    <span
                      className="
                        text-xs font-semibold text-[#3b342a]
                        sm:text-sm
                      "
                    >
                      {p.specs['Key detail'] || s.category}
                    </span>
                  </div>
                </Reveal>
              </div>
            </div>
          </div>

          {/* Slider controls and thumbnails */}
          <div
            className="
              relative z-30 -mt-10
              flex flex-col-reverse gap-5 pb-7
              md:-mt-20 md:min-h-20 md:flex-row
              md:items-center md:justify-between
              md:gap-4 md:pb-5
            "
          >
            <div
              className="
                flex flex-wrap items-center gap-2.5
                sm:gap-3
              "
            >
              <span
                className="
                  mr-1 text-xs font-bold
                  text-[#292a2d] tabular-nums
                "
              >
                {String(index + 1).padStart(2, '0')}{' '}

                <span className="font-medium text-[#94969c]">
                  / {String(slides.length).padStart(2, '0')}
                </span>
              </span>

              <div className="mr-1 flex items-center gap-1">
                {slides.map((slide, i) => (
                  <m.button
                    key={slide.id}
                    type="button"
                    aria-label={`Show featured product ${i + 1}`}
                    aria-pressed={index === i}
                    onClick={() => setIndex(i)}
                    className="
                      group flex h-11 w-6
                      items-center justify-center
                    "
                  >
                    <span
                      className={`
                        h-[3px] w-full rounded-full
                        transition-colors duration-300
                        ${
                          index === i
                            ? 'bg-[#a77736]'
                            : 'bg-[#dedfe2] group-hover:bg-[#c7b597]'
                        }
                      `}
                    />
                  </m.button>
                ))}
              </div>

              <m.button
                {...interaction}
                type="button"
                aria-label="Previous featured product"
                onClick={() => move(-1)}
                className={controlClass}
              >
                <LuArrowLeft size={18} />
              </m.button>

              <m.button
                {...interaction}
                type="button"
                aria-label="Next featured product"
                onClick={() => move(1)}
                className={controlClass}
              >
                <LuArrowRight size={18} />
              </m.button>

              <m.button
                {...interaction}
                type="button"
                data-rotation-control="true"
                aria-label={
                  paused ? 'Play slideshow' : 'Pause slideshow'
                }
                aria-pressed={paused}
                onClick={() => setPaused((value) => !value)}
                className={controlClass}
              >
                {paused ? (
                  <LuPlay size={15} />
                ) : (
                  <LuPause size={15} />
                )}
              </m.button>
            </div>

            <div
              aria-label="Choose a featured product"
              className="flex gap-2.5 sm:gap-3"
            >
              {slides.map((slide, i) => (
                <m.button
                  {...interaction}
                  key={slide.id}
                  type="button"
                  aria-label={`Show ${slide.product.name}`}
                  aria-pressed={index === i}
                  onClick={() => setIndex(i)}
                  className={`
                    relative size-[70px] shrink-0
                    overflow-hidden rounded-[18px]
                    border-2 bg-white/90
                    shadow-[5px_5px_16px_#b8ac9726,inset_0_1px_0_#ffffff]
                    transition-[border-color,box-shadow] duration-300
                    sm:size-[78px] lg:size-[88px]
                    motion-reduce:transition-none
                    ${
                      index === i
                        ? 'border-[#b38b4d] ring-2 ring-[#e6d1af]/55 ring-offset-2 ring-offset-white'
                        : 'border-white hover:border-[#d9c7a9]'
                    }
                  `}
                >
                  <Image
                    src={slide.product.images[0]}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 88px, 78px"
                    className="object-contain p-1.5"
                  />
                </m.button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </LazyMotion>
  );
}