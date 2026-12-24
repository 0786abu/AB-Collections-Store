'use client';
import { LuGift, LuArrowRight } from 'react-icons/lu';

import Button from '../ui/Button';
export default function OffersSection() {
  return (
    <section className="site-container section pt-0!">
      <div className="grid md:grid-cols-2 gap-4">
        <div className="soft-panel gold-panel p-6 flex flex-wrap items-center gap-5 border-dashed!">
          <span className="icon-button w-16! h-16! gold-text">
            <LuGift size={29} />
          </span>
          <div className="flex-1">
            <h3 className="text-lg!">A little welcome gift.</h3>
            <p className="gold-text font-extrabold text-3xl">Offers for your essentials</p>
            <p className="text-xs muted">Apply your coupon in the cart. Eligible items only.</p>
          </div>
          <Button href="/cart" size="small">
            View your bag <LuArrowRight size={13} />
          </Button>
        </div>
        <div className="soft-panel p-6 flex flex-col justify-center bg-[#f6f1e8]!">
          <span className="eyebrow">More in your bundle. Less on your bill.</span>
          <h3>
            Save up to <span className="gold-text">20%</span>
          </h3>
          <div className="mt-4">
            <Button href="/build-a-bundle" variant="gold" size="small">
              Build your bundle <LuArrowRight size={13} />
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
