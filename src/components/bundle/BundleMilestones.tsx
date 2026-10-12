'use client';

import { LuCheck } from 'react-icons/lu';
import { BUNDLE_TIERS, bundlePercent } from '@/lib/pricing';

export default function BundleMilestones({ count }: { count: number }) {
  const percent = bundlePercent(count);
  const remaining = Math.max(0, 5 - count);

  return (
    <div className="w-full min-w-0">
      {/* Mobile: 2×2 grid | Tablet/Desktop: single row */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {BUNDLE_TIERS.map((tier) => {
          const active = count === tier.count;
          const unlocked = count >= tier.count;

          return (
            <div
              key={tier.count}
              className={`
                flex min-w-0 items-center justify-center
                gap-1.5 whitespace-nowrap rounded-full
                border px-2 py-2
                text-[9px] font-bold leading-none
                transition-[color,background-color,border-color,box-shadow]
                duration-300 sm:px-3 sm:text-[10px]
                ${
                  active
                    ? `
                      border-[#c79549]
                      bg-[linear-gradient(135deg,#d6ad6d,#b27e35)]
                      text-white
                      shadow-[0_4px_10px_rgba(166,116,46,0.20)]
                    `
                    : unlocked
                      ? `
                        border-[#e6d2b1]
                        bg-[#f8efe1]
                        text-[#9d7131]
                      `
                      : `
                        border-[#ece7df]
                        bg-white
                        text-[#77766f]
                      `
                }
              `}
            >
              <span
                className={`
                  grid size-4 shrink-0 place-items-center
                  rounded-full border
                  ${
                    unlocked
                      ? 'border-white/50 bg-white/20'
                      : 'border-[#ded8cf] bg-[#f8f6f2]'
                  }
                `}
              >
                <LuCheck
                  size={10}
                  strokeWidth={2.4}
                  aria-hidden="true"
                />
              </span>

              <span>
                {tier.count} products · {tier.percent}%
              </span>
            </div>
          );
        })}
      </div>

      {/* Progress line */}
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[#eee9e1]">
        <div
          className="
            h-full rounded-full
            bg-[linear-gradient(90deg,#d4ae70,#ad7930)]
            transition-[width] duration-500
            ease-[cubic-bezier(0.22,1,0.36,1)]
          "
          style={{
            width: `${Math.min(100, (count / 5) * 100)}%`,
          }}
        />
      </div>

      {/* Mobile: stacked | Desktop: inline */}
      <div
        className="
          mt-3 flex flex-col items-center
          gap-1 px-2 text-center
          sm:flex-row sm:justify-center sm:gap-3
        "
      >
        <strong className="text-[11px] text-[#a8732d] sm:text-xs">
          {count} selected
          {percent > 0 && ` · ${percent}% unlocked`}
        </strong>

        <span
          aria-hidden="true"
          className="hidden size-1 rounded-full bg-[#d3c3a9] sm:block"
        />

        <span
          className="
            max-w-[260px] text-[10px]
            leading-relaxed text-[#87847d]
            sm:max-w-none sm:text-xs
          "
        >
          {count === 5
            ? 'Your best bundle savings.'
            : `Add ${remaining} more eligible ${
                remaining === 1 ? 'product' : 'products'
              } to unlock 20%.`}
        </span>
      </div>
    </div>
  );
}