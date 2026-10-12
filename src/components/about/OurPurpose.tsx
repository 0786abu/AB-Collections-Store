'use client';

import Link from 'next/link';
import {
  motion,
  useReducedMotion,
  type Variants,
} from 'framer-motion';
import {
  LuSmartphone,
  LuHeadphones,
  LuWatch,
  LuLaptop,
  LuGamepad2,
  LuArrowUpRight,
} from 'react-icons/lu';

const devices = [
  {
    title: 'Phones',
    description: 'Everyday essentials',
    icon: LuSmartphone,
  },
  {
    title: 'Earphones',
    description: 'Your daily soundtrack',
    icon: LuHeadphones,
  },
  {
    title: 'Watches',
    description: 'Details that fit',
    icon: LuWatch,
  },
  {
    title: 'Laptops',
    description: 'A cleaner setup',
    icon: LuLaptop,
  },
  {
    title: 'Gaming',
    description: 'Complete your setup',
    icon: LuGamepad2,
  },
];

export default function OurPurpose() {
  const reduceMotion = useReducedMotion();

  const stagger: Variants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: reduceMotion ? 0 : 0.09,
      },
    },
  };

  const reveal: Variants = {
    hidden: {
      opacity: 0,
      y: reduceMotion ? 0 : 22,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: reduceMotion ? 0 : 0.65,
        ease: [0.22, 1, 0.36, 1],
      },
    },
  };

  return (
    <motion.section
      className="section"
      aria-labelledby="our-purpose-title"
      initial={reduceMotion ? false : 'hidden'}
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
      variants={stagger}
    >
      <div
        className="
          relative isolate overflow-hidden rounded-[28px]
          border border-[#eee7dc] bg-white
          p-5 sm:p-8 lg:p-12
          shadow-[0_10px_35px_rgba(80,62,36,0.045)]
        "
      >
        {/* Quiet background detail */}
        <div
          aria-hidden="true"
          className="
            pointer-events-none absolute inset-0 -z-10
            bg-[radial-gradient(ellipse_at_top_left,#f5eee280,transparent_60%)]
          "
        />

        <div className="grid gap-7 md:grid-cols-2 md:gap-10 lg:gap-16">
          <motion.div variants={stagger}>
            <motion.div
              variants={reveal}
              className="mb-5 flex items-center gap-3"
            >
              <span className="h-px w-9 bg-[#b38b4d]" />

              <span
                className="
                  text-[10px] font-bold uppercase
                  tracking-[0.22em] text-[#a27c43]
                "
              >
                The purpose behind AB Collections
              </span>
            </motion.div>

            <motion.h2
              id="our-purpose-title"
              variants={reveal}
              className="
                text-[clamp(30px,4vw,49px)]!
                font-extrabold! leading-[1.12]!
                tracking-[-0.045em]! text-[#20211e]
              "
            >
              Small upgrades.
              <br />
              A{' '}
              <span className="relative inline-block text-[#ab8247]">
                clear purpose.

                <span
                  aria-hidden="true"
                  className="
                    absolute -bottom-2 left-0 h-px w-full
                    bg-gradient-to-r from-[#b38b4d]/50 to-transparent
                  "
                />
              </span>
            </motion.h2>

            <motion.p
              variants={reveal}
              className="
                mt-7 max-w-sm text-[13px]
                leading-relaxed text-[#817a70]
              "
            >
              Thoughtful essentials for the devices you use every day.
            </motion.p>
          </motion.div>

          <motion.div
            variants={stagger}
            className="
              flex flex-col justify-center gap-4
              md:border-l md:border-[#eae2d6] md:pl-8 lg:pl-12
            "
          >
            <motion.p
              variants={reveal}
              className="text-[14px] leading-[1.9] text-[#686961]"
            >
              AB Collections brings together mobile accessories for the
              things you do every day—from charging and connecting to
              protecting your device.
            </motion.p>

            <motion.p
              variants={reveal}
              className="text-[14px] leading-[1.9] text-[#686961]"
            >
              Whether you’re replacing a cable or building a complete
              setup, start with the details that matter:{' '}
              <span className="font-semibold text-[#353730]">
                device fit, ports, power and product condition.
              </span>
            </motion.p>

            <motion.div variants={reveal} className="mt-1">
              <Link
                href="/shop"
                className="
                  group/link inline-flex min-h-11 items-center gap-3
                  rounded-full border border-white bg-[#faf8f4]
                  py-2 pl-5 pr-2
                  text-[12px] font-semibold text-[#574733]
                  shadow-[3px_4px_9px_#86714e15,-3px_-3px_8px_#ffffff]
                  transition-shadow
                  hover:shadow-[4px_6px_12px_#86714e25]
                  focus-visible:outline-2
                  focus-visible:outline-offset-4
                  focus-visible:outline-[#b38b4d]
                "
              >
                Explore the collection

                <span
                  className="
                    grid size-8 place-items-center rounded-full
                    border border-[#ecdcc2] bg-[#f3e8d5]
                    text-[#9a722f]
                    transition-transform duration-200
                    motion-safe:group-hover/link:rotate-45
                  "
                >
                  <LuArrowUpRight size={16} aria-hidden="true" />
                </span>
              </Link>
            </motion.div>
          </motion.div>
        </div>

        <motion.div
          variants={reveal}
          aria-hidden="true"
          className="
            my-7 h-px sm:my-9
            bg-gradient-to-r from-transparent
            via-[#dbc7a6] to-transparent
          "
        />

        <motion.ul
          variants={stagger}
          className="
            m-0! grid list-none grid-cols-2
            gap-3 p-0! sm:grid-cols-5 sm:gap-4
          "
        >
          {devices.map(({ title, description, icon: Icon }, index) => (
            <motion.li
              key={title}
              variants={reveal}
              whileHover={reduceMotion ? undefined : { y: -4 }}
              transition={{
                duration: 0.24,
                ease: [0.22, 1, 0.36, 1],
              }}
              className={`
                group/device relative flex flex-col items-center
                rounded-[20px] border border-white
                bg-[linear-gradient(145deg,#fdfcf9,#f5f2ec)]
                px-3 py-5 text-center
                shadow-[4px_5px_12px_#7d68451a,-4px_-4px_10px_#ffffff]
                ${
                  index === devices.length - 1
                    ? 'col-span-2 sm:col-span-1'
                    : ''
                }
              `}
            >
              <div
                className="
                  mb-3 grid size-12 place-items-center
                  rounded-[15px] border border-[#fffdf8]
                  bg-[#f5efe4] text-[#a78043]
                  shadow-[inset_2px_2px_5px_#9574451a,inset_-3px_-3px_7px_#ffffff]
                  transition-colors duration-200
                  group-hover/device:bg-[#eee3cf]
                "
              >
                <Icon size={23} strokeWidth={1.5} aria-hidden="true" />
              </div>

              <span className="text-[12px] font-bold text-[#36382f]">
                {title}
              </span>

              <span className="mt-1 text-[10px] leading-relaxed text-[#898479]">
                {description}
              </span>
            </motion.li>
          ))}
        </motion.ul>
      </div>
    </motion.section>
  );
}