'use client';
import { LuCheck } from 'react-icons/lu';
import { BUNDLE_TIERS, bundlePercent } from '@/lib/pricing';
export default function BundleMilestones({ count }: { count: number }) {
  const percent = bundlePercent(count);
  return (
    <div>
      <div className="milestone-track flex-w mb-2">
        {BUNDLE_TIERS.map((t) => (
          <div
            key={t.count}
            className={`pill ${count === t.count ? 'selected' : count > t.count ? 'tinted' : ''}`}
          >
            <LuCheck size={17} />
            {t.count} products · {t.percent}%
          </div>
        ))}
      </div>
      <p className="text-center text-xs mt-4">
        <b className="gold-text">
          {count} selected{percent > 0 ? ` · ${percent}% unlocked` : ''}
        </b>
        <span className="muted ml-3">
          {count === 5
            ? 'Your best bundle savings.'
            : `Add ${Math.max(0, 5 - count)} more eligible products to unlock 20%.`}
        </span>
      </p>
    </div>
  );
}
