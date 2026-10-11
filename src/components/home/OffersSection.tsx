'use client';
import { LuGift, LuCopy, LuArrowRight } from 'react-icons/lu';
import toast from 'react-hot-toast';
import Button from '../ui/Button';
export default function OffersSection() {
  return (
    <section className="container section pt-0!">
      <div className="grid md:grid-cols-2 gap-4">
        <div className="soft-panel gold-panel p-6 flex flex-wrap items-center gap-5 border-dashed!">
          <span className="icon-button w-16! h-16! gold-text">
            <LuGift size={29} />
          </span>
          <div className="flex-1">
            <h3 className="text-lg!">A little welcome gift.</h3>
            <p className="gold-text font-extrabold text-3xl mt-1">WELCOME10</p>
            <p className="text-xs muted">10% off full-price individual items</p>
          </div>
          <Button
            size="small"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText('WELCOME10');
                toast.success('WELCOME10 copied');
              } catch {
                toast('Use code WELCOME10');
              }
            }}
          >
            <LuCopy size={13} />
            Copy code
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
