'use client';
import { useState } from 'react';
import Image from 'next/image';
import type { Product } from '@/types';
import Button from '../ui/Button';
import { LuCircleHelp, LuArrowRight } from 'react-icons/lu';
export default function ProductInformation({ product: p }: { product: Product }) {
  const [tab, setTab] = useState('Overview');
  return (
    <section className="mt-8">
      <div className="flex justify-center gap-4 md:gap-12 border-b border-stone-200 overflow-auto">
        <button
          className={`py-4 text-xs whitespace-nowrap ${tab === 'Overview' ? 'border-b-2 border-gold gold-text font-bold' : 'muted'}`}
          onClick={() => setTab('Overview')}
        >
          Overview
        </button>
        <button
          className={`py-4 text-xs whitespace-nowrap ${tab === 'Specifications' ? 'border-b-2 border-gold gold-text font-bold' : 'muted'}`}
          onClick={() => setTab('Specifications')}
        >
          Specifications
        </button>
        <a className="py-4 text-sm muted" href="#reviews">
          Reviews
        </a>
        <button
          className={`py-4 text-xs whitespace-nowrap ${tab === 'Delivery options' ? 'border-b-2 border-gold gold-text font-bold' : 'muted'}`}
          onClick={() => setTab('Delivery options')}
        >
          Delivery options
        </button>
      </div>
      <div className="grid md:grid-cols-[.9fr_1.3fr] gap-7 mt-6">
        <div>
          <h3>{tab === 'Overview' ? 'Product details' : tab}</h3>
          <p className="text-xs muted mt-3 mb-4">
            {tab === 'Delivery options'
              ? 'Choose standard delivery, express or collection at checkout. Delivery charges are calculated separately from product and bundle savings.'
              : p.description}
          </p>
          <div className="soft-panel p-3 mt-2 rounded-xl!">
            {Object.entries(
              tab === 'Delivery options'
                ? {
                    'Standard delivery': 'Rs. 250',
                    'Express delivery': 'Rs. 450',
                    Collection: 'No delivery charge',
                  }
                : p.specs,
            ).map(([key, value], i) => (
              <div
                key={key}
                className={`grid grid-cols-2 py-2 text-xs ${i ? 'border-t border-stone-200' : ''}`}
              >
                <span className="muted">{key}</span>
                <span>{value}</span>
              </div>
            ))}
          </div>
          <Button href="/contact" size="small" className="w-full justify-between! mt-3">
            <span className="flex gap-2">
              <LuCircleHelp className="gold-text" />
              Need help choosing?
            </span>
            <LuArrowRight size={15} />
          </Button>
        </div>
        <div className="soft-panel grid grid-cols-[1.1fr_1fr] overflow-hidden min-h-[290px]">
          <div className="relative">
            <Image
              src={p.images[3]}
              alt={`${p.name} in an everyday setup`}
              fill
              sizes="400px"
              quality={90}
              className="object-cover"
            />
          </div>
          <div className="p-5 lg:p-7 flex flex-col justify-center">
            <span className="eyebrow text-[8px]!">Thoughtfully chosen</span>
            <h3 className="text-[25px]!">
              Small details.
              <br />
              Big everyday
              <br />
              difference.
            </h3>
            <p className="text-xs muted mt-4">
              A cleaner, smarter way to complete your daily setup.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
