'use client';

import Image from 'next/image';
import {
  motion,
  useReducedMotion,
  type Variants,
} from 'framer-motion';
import {
  LuArrowRight,
  LuMessagesSquare,
  LuPackage,
  LuZap,
  LuCable,
  LuShieldCheck,
} from 'react-icons/lu';
import { products } from '@/data/products';
import Button from '../ui/Button';

const essentials = [
  { label: 'Charge', icon: LuZap },
  { label: 'Connect', icon: LuCable },
  { label: 'Protect', icon: LuShieldCheck },
];

export default function AboutHero() {
  const reduceMotion = useReducedMotion();

  const stagger: Variants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: reduceMotion ? 0 : 0.1,
      },
    },
  };

  const reveal: Variants = {
    hidden: {
      opacity: 0,
      y: reduceMotion ? 0 : 24,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: reduceMotion ? 0 : 0.75,
        ease: [0.22, 1, 0.36, 1],
      },
    },
  };

  const photograph: Variants = {
    hidden: {
      opacity: 0,
      scale: reduceMotion ? 1 : 1.035,
      x: reduceMotion ? 0 : 18,
    },
    visible: {
      opacity: 1,
      scale: 1,
      x: 0,
      transition: {
        duration: reduceMotion ? 0 : 1.1,
        ease: [0.22, 1, 0.36, 1],
      },
    },
  };

  return (
    <motion.section
      aria-labelledby="about-hero-title"
      initial={reduceMotion ? false : 'hidden'}
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
      variants={stagger}
      className="
        relative isolate mt-5 flex flex-col overflow-hidden
        rounded-[26px] border border-[#eee4d5]
        bg-[#faf7f1]
        shadow-[0_12px_35px_rgba(91,69,35,0.055)]
        sm:rounded-[32px]
        md:block md:min-h-[500px]
        lg:min-h-[540px]
      "
    >
      {/* Background photograph — full product remains visible */}
      <motion.div
        variants={photograph}
        className="
          relative order-2 h-[240px] w-full
          sm:h-[320px]
          md:absolute md:inset-y-0 md:right-0
          md:h-full md:w-[65%]
        "
      >
        <Image
          src="/images/editorial/bundle.webp"
          alt="Thoughtfully arranged charging and protection essentials"
          fill
          priority
          quality={95}
          sizes="(max-width: 767px) 100vw, 65vw"
          className="object-contain object-center md:object-right"
        />

        {/* Photo blends into the copy on desktop */}
        <div
          aria-hidden="true"
          className="
            pointer-events-none absolute inset-0 hidden
            bg-[linear-gradient(90deg,#faf7f1_0%,#faf7f1cc_15%,#faf7f140_35%,transparent_55%)]
            md:block
          "
        />

        {/* Top and bottom fades */}
        <div
          aria-hidden="true"
          className="
            pointer-events-none absolute inset-0
            bg-[linear-gradient(180deg,#faf7f1_0%,transparent_18%,transparent_80%,#faf7f1_100%)]
          "
        />
      </motion.div>

      {/* Main content */}
      <motion.div
        variants={stagger}
        className="
          relative z-10 order-1
          px-6 pb-4 pt-8
          sm:px-9 sm:pt-10
          md:w-[58%] md:px-10 md:py-12
          lg:w-[55%] lg:px-14 lg:py-14
        "
      >
        <motion.div
          variants={reveal}
          className="mb-6 flex items-center gap-3"
        >
          <span
            aria-hidden="true"
            className="
              grid size-8 shrink-0 place-items-center
              rounded-full border border-white bg-[#f5ecdd]
              shadow-[inset_2px_2px_4px_#aa85501a,inset_-2px_-2px_5px_#ffffff]
            "
          >
            <span className="size-1.5 rounded-full bg-[#b38b4d]" />
          </span>

          <span
            className="
              text-[10px] font-bold uppercase
              tracking-[0.22em] text-[#a27a3f]
              sm:text-[11px]
            "
          >
            About AB Collections
          </span>
        </motion.div>

        <motion.h1
          id="about-hero-title"
          variants={reveal}
          className="
            text-[clamp(34px,4.2vw,60px)]!
            font-extrabold! leading-[1.1]!
            tracking-[-0.05em]! text-[#23231f]
          "
        >
          Everyday tech.
          <span className="mt-1 block text-[#ad8247]">
            Thoughtfully chosen.
          </span>
        </motion.h1>

        <motion.p
          variants={reveal}
          className="
            mt-6 max-w-[390px]
            text-[13px] leading-[1.9] text-[#79776f]
            sm:text-[14px]
          "
        >
          Chargers, cables, power banks and protection—find the
          essentials that bring your everyday setup together.
        </motion.p>

        <motion.div
          variants={reveal}
          className="mt-7 flex flex-wrap items-center gap-3"
        >
          <Button
            href="/shop"
            variant="gold"
            className="
              group/cta min-h-12 rounded-full!
              px-5! text-[12px]!
            "
          >
            Explore the collection
            <LuArrowRight
              size={17}
              aria-hidden="true"
              className="
                transition-transform duration-200
                motion-safe:group-hover/cta:translate-x-1
              "
            />
          </Button>

          <Button
            href="/contact"
            className="
              min-h-12 rounded-full!
              border-white! bg-white/75!
              px-5! text-[12px]!
            "
          >
            <LuMessagesSquare size={17} aria-hidden="true" />
            Need help choosing?
          </Button>
        </motion.div>

        <motion.div
          variants={reveal}
          className="
            mt-8 flex flex-wrap items-center
            gap-x-5 gap-y-3
          "
        >
          {essentials.map(({ label, icon: Icon }) => (
            <span
              key={label}
              className="
                inline-flex items-center gap-2
                text-[11px] font-medium text-[#797264]
              "
            >
              <Icon
                size={15}
                strokeWidth={1.6}
                aria-hidden="true"
                className="text-[#aa8349]"
              />
              {label}
            </span>
          ))}
        </motion.div>

        <motion.div
          variants={reveal}
          className="
            mt-6 flex items-center gap-3
            border-t border-[#e5dac8] pt-5
            md:max-w-[360px]
          "
        >
          <span
            className="
              grid size-9 shrink-0 place-items-center
              rounded-[12px] border border-white bg-[#f7f1e7]
              text-[#a77f42]
              shadow-[3px_3px_7px_#846a4112,-3px_-3px_7px_#ffffff]
            "
          >
            <LuPackage size={18} strokeWidth={1.5} aria-hidden="true" />
          </span>

          <p className="text-[11px] leading-relaxed text-[#858075]">
            <span className="font-bold text-[#4b4438]">
              {products.length} curated products
            </span>
            <span className="block">
              Small details. Better everyday.
            </span>
          </p>
        </motion.div>
      </motion.div>

      {/* Floating image detail */}
      <motion.div
        variants={reveal}
        className="
          absolute bottom-7 right-7 z-20 hidden
          w-[210px] rounded-[20px]
          border border-white/90 bg-white/85
          p-5 backdrop-blur-md
          shadow-[5px_7px_18px_#6550321a,inset_0_1px_1px_#ffffff]
          lg:block
        "
      >
        <span
          className="
            text-[9px] font-bold uppercase
            tracking-[0.22em] text-[#aa8042]
          "
        >
          The everyday edit
        </span>

        <p className="mt-2 text-[15px] font-bold leading-snug text-[#37352e]">
          A little upgrade.
          <br />
          A better setup.
        </p>

        <span
          aria-hidden="true"
          className="mt-4 block h-px w-10 bg-[#c3a371]"
        />
      </motion.div>
    </motion.section>
  );
}