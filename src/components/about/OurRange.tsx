'use client';

import Image from 'next/image';
import Link from 'next/link';
import {
  motion,
  useReducedMotion,
  type Variants,
} from 'framer-motion';
import { LuArrowUpRight } from 'react-icons/lu';
import { categories } from '@/data/categories';
import SectionHeading from '../ui/SectionHeading';

const rangeDetails: Record<
  string,
  { title: string; description: string }
> = {
  Chargers: {
    title: 'Charging',
    description: 'Power your everyday.',
  },
  Cables: {
    title: 'Cables',
    description: 'Make the connection.',
  },
  'Power banks': {
    title: 'Power banks',
    description: 'Keep your day moving.',
  },
  Cases: {
    title: 'Protection',
    description: 'Look after your essentials.',
  },
};

export default function OurRange() {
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
        staggerChildren: reduceMotion ? 0 : 0.1,
      },
    },
  };

  const range = categories.filter((category) =>
    Object.prototype.hasOwnProperty.call(rangeDetails, category.name),
  );

  return (
    <section className="section pt-0!">
      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={{ once: true, amount: 0.4 }}
        variants={reveal}
      >
        <SectionHeading
          eyebrow="Browse our range"
          title="Choose by what you need."
        />
      </motion.div>

      <motion.ul
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        variants={stagger}
        className="
          m-0! grid list-none grid-cols-2
          gap-3 p-0! sm:gap-5 md:grid-cols-4
        "
      >
        {range.map((category, index) => {
          const details = rangeDetails[category.name];

          return (
            <motion.li
              key={category.name}
              variants={reveal}
              className="min-w-0 [container-type:inline-size]"
            >
              <Link
                href={`/shop?category=${encodeURIComponent(category.name)}`}
                className="
                  group/range relative flex h-full flex-col
                  overflow-hidden rounded-[22px]
                  border border-[#eae2d6] bg-white
                  shadow-[0_5px_18px_rgba(95,75,43,0.045)]
                  transition-[border-color,box-shadow] duration-300
                  hover:border-[#cbb38b]
                  hover:shadow-[0_12px_26px_rgba(95,75,43,0.10)]
                  focus-visible:outline-2
                  focus-visible:outline-offset-4
                  focus-visible:outline-[#b38b4d]
                  motion-reduce:transition-none
                "
              >
                {/* Sculpted image surface */}
                <div
                  className="
                    relative m-[3cqw] aspect-[1/1.02]
                    overflow-hidden rounded-[17px]
                    rounded-br-[12cqw]
                    border border-white
                    bg-[linear-gradient(145deg,#faf8f4,#f0ebe2)]
                    shadow-[inset_2px_2px_7px_rgba(112,90,54,0.045)]
                  "
                >
                  <span
                    aria-hidden="true"
                    className="
                      absolute left-[4cqw] top-[4cqw] z-10
                      text-[clamp(9px,3.3cqw,12px)]
                      font-semibold tracking-[0.1em]
                      text-[#b09a78]
                    "
                  >
                    {String(index + 1).padStart(2, '0')}
                  </span>

                  <div className="absolute inset-[0%]">
                    <Image
                      src={category.image}
                      alt={`${details.title} accessories`}
                      fill
                      quality={90}
                      sizes="
                        (max-width: 767px) 46vw,
                        (max-width: 1023px) 24vw,
                        300px
                      "
                      className="
                        object-contain object-center
                        transition-transform duration-700
                        ease-[cubic-bezier(0.22,1,0.36,1)]
                        scale-[1.02]
                        motion-safe:group-hover/range:scale-[1.06]
                        motion-reduce:transition-none
                      "
                    />
                  </div>

                  {/* Fine detail line */}
                  <span
                    aria-hidden="true"
                    className="
                      absolute bottom-[4cqw] left-[4cqw]
                      h-px w-[10cqw] bg-[#cbb38b]
                      transition-[width] duration-300
                      group-hover/range:w-[16cqw]
                    "
                  />
                </div>

                <div className="flex flex-1 items-center gap-2 px-[5cqw] pb-[6cqw] pt-[3cqw]">
                  <div className="min-w-0 flex-1">
                    <h3
                      className="
                        text-[clamp(13px,5.5cqw,19px)]!
                        font-bold! leading-tight!
                        tracking-[-0.025em]! text-[#35362f]
                      "
                    >
                      {details.title}
                    </h3>

                    <p
                      className="
                        mt-[2cqw]
                        text-[clamp(9px,3.4cqw,12px)]
                        leading-relaxed text-[#8a847a]
                      "
                    >
                      {details.description}
                    </p>
                  </div>

                  <span
                    aria-hidden="true"
                    className="
                      grid size-[13cqw] min-h-8 min-w-8
                      max-h-11 max-w-11 shrink-0
                      place-items-center rounded-full
                      border border-white bg-[#f6efe3]
                      text-[#a68042]
                      shadow-[3px_4px_8px_#8f73441a,-3px_-3px_8px_#ffffff]
                      transition-[background-color,color] duration-300
                      group-hover/range:bg-[#b38b4d]
                      group-hover/range:text-white
                    "
                  >
                    <LuArrowUpRight
                      className="
                        size-[clamp(15px,6cqw,21px)]
                        transition-transform duration-300
                        motion-safe:group-hover/range:rotate-45
                      "
                    />
                  </span>
                </div>
              </Link>
            </motion.li>
          );
        })}
      </motion.ul>
    </section>
  );
}