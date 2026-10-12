'use client';

import { useId, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { LuPlus } from 'react-icons/lu';
import { faqs } from '@/data/faq';

type FaqItemData = (typeof faqs)[number];

function FaqItem({
  item,
  index,
  reduceMotion,
}: {
  item: FaqItemData;
  index: number;
  reduceMotion: boolean;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();

  const buttonId = `${id}-button`;
  const panelId = `${id}-panel`;

  return (
    <div
      className={`
        overflow-hidden rounded-[20px] border
        transition-[background-color,border-color,box-shadow]
        duration-300 motion-reduce:transition-none
        ${
          open
            ? 'border-[#dac6a5] bg-[#fcfaf6] shadow-[0_5px_18px_rgba(107,83,44,0.065)]'
            : 'border-[#eee7dc] bg-white shadow-[0_2px_8px_rgba(107,83,44,0.025)] hover:border-[#d9c8ad] hover:bg-[#fdfbf7]'
        }
      `}
    >
      <h3 className="m-0! text-sm! font-semibold! leading-normal!">
        <button
          id={buttonId}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          className="
            flex min-h-[72px] w-full items-center
            gap-3 rounded-[19px] px-4 py-4
            text-left sm:gap-4 sm:px-6
            focus-visible:outline-2
            focus-visible:outline-offset-[-3px]
            focus-visible:outline-[#b38b4d]
          "
        >
          <span
            aria-hidden="true"
            className={`
              shrink-0 text-[10px] font-semibold
              tracking-[0.1em] transition-colors duration-300
              ${open ? 'text-[#a57b3e]' : 'text-[#b5aa98]'}
            `}
          >
            {String(index + 1).padStart(2, '0')}
          </span>

          <span
            className={`
              flex-1 text-[13px] font-semibold
              leading-relaxed sm:text-[14px]
              transition-colors duration-300
              ${open ? 'text-[#906b33]' : 'text-[#414239]'}
            `}
          >
            {item.question}
          </span>

          <span
            aria-hidden="true"
            className={`
              grid size-9 shrink-0 place-items-center
              rounded-full border border-white
              transition-[background-color,color,box-shadow]
              duration-300 motion-reduce:transition-none
              ${
                open
                  ? 'bg-[#f1e5d0] text-[#a27a38] shadow-[inset_2px_2px_5px_#98734420,inset_-2px_-2px_5px_#ffffff]'
                  : 'bg-[#faf7f1] text-[#a68a60] shadow-[2px_3px_7px_#8f734415,-2px_-2px_6px_#ffffff]'
              }
            `}
          >
            <motion.span
              initial={false}
              animate={{ rotate: open ? 45 : 0 }}
              transition={{
                duration: reduceMotion ? 0 : 0.25,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="flex"
            >
              <LuPlus size={18} strokeWidth={1.7} />
            </motion.span>
          </span>
        </button>
      </h3>

      {/* Persistent panel keeps aria-controls connected */}
      <motion.div
        id={panelId}
        aria-labelledby={buttonId}
        aria-hidden={!open}
        inert={!open}
        initial={false}
        animate={{
          height: open ? 'auto' : 0,
          opacity: open ? 1 : 0,
        }}
        transition={{
          height: {
            duration: reduceMotion ? 0 : 0.35,
            ease: [0.22, 1, 0.36, 1],
          },
          opacity: {
            duration: reduceMotion ? 0 : 0.2,
          },
        }}
        className="overflow-hidden"
      >
        <div className="px-4 pb-5 sm:px-6 sm:pb-6">
          <div className="ml-7 sm:ml-9">
            <div
              aria-hidden="true"
              className="
                mb-4 h-px
                bg-gradient-to-r
                from-[#dfcfb5] to-transparent
              "
            />

            <p
              className="
                m-0! max-w-3xl whitespace-pre-line
                text-[12px] leading-[1.9]
                text-[#817b70] sm:text-[13px]
              "
            >
              {item.answer}
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default function Faq({
  items = faqs.slice(0, 3),
}: {
  items?: typeof faqs;
}) {
  const reduceMotion = Boolean(useReducedMotion());

  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <FaqItem
          key={item.question}
          item={item}
          index={index}
          reduceMotion={reduceMotion}
        />
      ))}
    </div>
  );
}