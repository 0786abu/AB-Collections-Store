'use client';

import {
  motion,
  useReducedMotion,
  type Variants,
} from 'framer-motion';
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

const principles = [
  {
    title: 'Clear product details.',
    text: 'Check the specs and condition before you choose.',
    icon: LuFileText,
    label: 'Know what you’re choosing',
  },
  {
    title: 'Compatibility first.',
    text: 'Start with your device, ports and everyday needs.',
    icon: LuSmartphone,
    label: 'Find the right fit',
  },
  {
    title: 'Build your setup, your way.',
    text: 'Pick the accessories that work for you.',
    icon: LuPackage,
    label: 'Make it your own',
  },
];

export default function OurPrinciples() {
  const reduceMotion = useReducedMotion();

  const reveal: Variants = {
    hidden: {
      opacity: 0,
      y: reduceMotion ? 0 : 24,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: reduceMotion ? 0 : 0.7,
        ease: [0.22, 1, 0.36, 1],
      },
    },
  };

  const stagger: Variants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: reduceMotion ? 0 : 0.12,
      },
    },
  };

  const viewport = { once: true, amount: 0.2 };

  return (
    <section className="section">
      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={viewport}
        variants={reveal}
      >
        <SectionHeading
          eyebrow="Our principles"
          title="A better way to choose."
        />
      </motion.div>

      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={viewport}
        variants={stagger}
        className="mb-8 grid gap-4 md:grid-cols-3 lg:gap-6"
      >
        {principles.map(({ title, text, icon: Icon, label }, index) => (
          <motion.article
            key={title}
            variants={reveal}
            className="
              group/principle relative flex h-full flex-col
              overflow-hidden rounded-[24px]
              border border-[#eee7dc]
              bg-[linear-gradient(145deg,#fffefa,#f7f4ee)]
              p-6 lg:p-8
              shadow-[5px_7px_18px_rgba(95,75,43,0.045),-4px_-4px_12px_#ffffff]
              transition-[border-color,box-shadow] duration-300
              hover:border-[#d6c2a0]
              hover:shadow-[6px_10px_24px_rgba(95,75,43,0.09)]
              motion-reduce:transition-none
            "
          >
            <div className="mb-6 flex items-center justify-between">
              <span
                className="
                  grid size-14 place-items-center
                  rounded-[18px] border border-white
                  bg-[#f6f0e6] text-[#ab8346]
                  shadow-[inset_3px_3px_7px_#9c7c4a18,inset_-3px_-3px_8px_#ffffff]
                  transition-colors duration-300
                  group-hover/principle:bg-[#eee3d0]
                "
              >
                <Icon size={26} strokeWidth={1.5} aria-hidden="true" />
              </span>

              <span
                aria-hidden="true"
                className="
                  text-[34px] font-light leading-none
                  tracking-[-0.06em] text-[#d7c8b0]
                "
              >
                {String(index + 1).padStart(2, '0')}
              </span>
            </div>

            <span
              className="
                mb-3 text-[9px] font-bold uppercase
                tracking-[0.16em] text-[#a58453]
              "
            >
              {label}
            </span>

            <h3
              className="
                text-[20px]! font-bold! leading-[1.3]!
                tracking-[-0.035em]! text-[#35372f]
              "
            >
              {title}
            </h3>

            <p className="mt-3 text-[13px] leading-[1.85] text-[#827d73]">
              {text}
            </p>

            <div className="mt-auto pt-7">
              <span
                aria-hidden="true"
                className="
                  block h-px w-9 bg-[#cbb38a]
                  transition-[width] duration-500
                  group-hover/principle:w-16
                  motion-reduce:transition-none
                "
              />
            </div>
          </motion.article>
        ))}
      </motion.div>

      {/* Bundle section reveals separately as you scroll */}
      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={viewport}
        variants={reveal}
      >
        <BundleBanner
          title="Your essentials."
          subtitle="One smarter bundle."
          tiers
        />
      </motion.div>

      {/* Helpful next step */}
      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={viewport}
        variants={reveal}
        className="
          relative mt-5 flex flex-col gap-5
          overflow-hidden rounded-[24px]
          border border-[#e9dfcf]
          bg-[linear-gradient(120deg,#faf6ee,#fffdf9)]
          p-6 sm:flex-row sm:items-center lg:p-7
          shadow-[0_5px_18px_rgba(95,75,43,0.035)]
        "
      >
        <div className="flex min-w-0 flex-1 items-start gap-4 sm:items-center">
          <span
            className="
              grid size-14 shrink-0 place-items-center
              rounded-[18px] border border-white
              bg-[#f5ecdd] text-[#aa8143]
              shadow-[3px_4px_9px_#93744315,-3px_-3px_8px_#ffffff]
            "
          >
            <LuMessagesSquare
              size={25}
              strokeWidth={1.5}
              aria-hidden="true"
            />
          </span>

          <div className="min-w-0">
            <h3
              className="
                text-[20px]! font-bold! leading-tight!
                tracking-[-0.03em]! text-[#393a31]
              "
            >
              Not sure what fits?
            </h3>

            <p className="mt-2 max-w-md text-[12px] leading-relaxed text-[#837b6d]">
              Tell us about your device and the accessory you need.
              We’ll help you narrow down your options.
            </p>
          </div>
        </div>

        <Button
          href="/contact"
          variant="gold"
          size="small"
          className="
            group/contact min-h-11 shrink-0
            rounded-full! px-5!
            max-sm:w-full
          "
        >
          Let’s find your fit

          <LuArrowRight
            size={16}
            aria-hidden="true"
            className="
              transition-transform duration-200
              motion-safe:group-hover/contact:translate-x-1
            "
          />
        </Button>
      </motion.div>
    </section>
  );
}