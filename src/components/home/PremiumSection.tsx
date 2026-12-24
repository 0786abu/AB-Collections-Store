import Image from 'next/image';
import { LuArrowRight, LuAward, LuShieldCheck } from 'react-icons/lu';
import type { Product } from '@/types';
import { money, salePercent } from '@/lib/money';
import SectionHeading from '../ui/SectionHeading';
import Button from '../ui/Button';

export default async function PremiumSection() {
  let products: Product[];
  try {
    if (!process.env.APP_ORIGIN) throw new Error('APP_ORIGIN is required');
    const response = await fetch(
      new URL('/api/products/collections/premium', process.env.APP_ORIGIN),
      { cache: 'no-store', signal: AbortSignal.timeout(15000) },
    );
    if (!response.ok) throw new Error('Collection request failed');
    const data: { products: Product[] } = await response.json();
    if (!Array.isArray(data.products)) throw new Error('Invalid collection response');
    products = data.products;
  } catch {
    return (
      <section className="site-container section" data-home-collection="premium">
        <SectionHeading
          title="For those who want more."
          href="/shop?collection=premium"
          label="View collection"
        />
        <p role="status" className="muted">
          Products are temporarily unavailable. Please try again shortly.
        </p>
      </section>
    );
  }
  if (!products.length) return null;
  const featured = products[0];
  const secondaryProducts = products.slice(1, 4);

  const featuredSale = salePercent(featured.price, featured.originalPrice);

  return (
    <section className="site-container section" data-home-collection="premium">
      <SectionHeading
        eyebrow="Top of the line"
        title="For those who want more."
        href="/shop?collection=premium"
        label="Explore premium products"
      />

      <div
        className={
          'grid gap-4 lg:gap-5 ' + (secondaryProducts.length ? 'lg:grid-cols-[1.35fr_1fr]' : '')
        }
      >
        {/* Main featured product */}
        <article className="relative isolate min-h-[470px] overflow-hidden rounded-[28px] border border-white/10 bg-[#1c2022] shadow-[0_18px_45px_rgba(25,27,28,0.16)] sm:min-h-[500px] lg:min-h-[540px]">
          <Image
            src={featured.images[4]}
            alt={featured.name}
            fill
            priority={false}
            sizes="(max-width:1023px) 100vw, 58vw"
            quality={95}
            className="object-cover object-center sm:object-right"
          />

          {/* Image depth and readability */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[linear-gradient(90deg,rgba(14,16,17,0.96)_0%,rgba(14,16,17,0.82)_34%,rgba(14,16,17,0.28)_68%,rgba(14,16,17,0.05)_100%)]"
          />

          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.08)_0%,transparent_50%,rgba(0,0,0,0.42)_100%)]"
          />

          {/* Fine inset frame */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 rounded-[22px] border border-white/10"
          />

          <div className="relative z-10 flex min-h-[470px] max-w-[480px] flex-col p-6 sm:min-h-[500px] sm:p-9 lg:min-h-[540px] lg:p-11">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-[14px] border border-[#d9b875]/25 bg-[#d9b875]/10 text-[#e0be7f] shadow-[inset_0_1px_1px_rgba(255,255,255,0.12)]">
                <LuAward size={20} strokeWidth={1.5} aria-hidden="true" />
              </span>

              <div>
                <span className="block text-[9px] font-bold uppercase tracking-[0.22em] text-[#d7b777]">
                  Premium picks
                </span>

                <span className="mt-1 block text-[10px] text-white/45">
                  Selected for performance
                </span>
              </div>
            </div>

            <div className="my-auto py-9">
              <span className="mb-5 block h-px w-12 bg-gradient-to-r from-[#d8b675] to-transparent" />

              <h2 className="line-clamp-3 max-w-[390px] text-[clamp(32px,4.2vw,51px)]! font-extrabold! leading-[1.07]! tracking-[-0.05em]! text-white">
                {featured.shortName}
              </h2>

              <p className="line-clamp-3 max-w-[320px] text-[13px] leading-[1.8] text-white/60">
                {featured.description}
              </p>

              <div className="mt-6 flex flex-wrap gap-2">
                {[...featured.tags.slice(0, 2), featured.condition].map((detail) => (
                  <span
                    key={detail}
                    className="rounded-full border border-white/10 bg-white/[0.07] px-3 py-1.5 text-[9px] font-semibold text-white/70 backdrop-blur-sm"
                  >
                    {detail}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-5 border-t border-white/10 pt-6 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <span className="block text-[9px] font-semibold uppercase tracking-[0.16em] text-white/40">
                  {featured.name}
                </span>

                <div className="mt-2 flex flex-wrap items-baseline gap-3">
                  <strong className="text-[25px] font-extrabold tracking-[-0.04em] text-white">
                    {money(featured.price)}
                  </strong>

                  {featured.originalPrice && (
                    <span className="text-[11px] text-white/40 line-through">
                      {money(featured.originalPrice)}
                    </span>
                  )}

                  {featuredSale > 0 && (
                    <span className="rounded-full bg-[#d5ad68] px-2.5 py-1 text-[9px] font-extrabold text-[#282116]">
                      Save {featuredSale}%
                    </span>
                  )}
                </div>
              </div>

              <Button
                href={`/product/${featured.slug}`}
                variant="gold"
                size="small"
                className="shrink-0 justify-center! rounded-full! px-5! max-sm:w-full"
              >
                Explore premium
                <LuArrowRight size={15} aria-hidden="true" />
              </Button>
            </div>
          </div>
        </article>

        {/* Secondary premium products */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 lg:auto-rows-fr lg:gap-5">
          {secondaryProducts.map((product, index) => {
            const id = product.id;
            const label = product.category;
            const description = product.description;
            const Icon = LuAward;
            const sale = salePercent(product.price, product.originalPrice);

            return (
              <article
                key={id}
                className="relative isolate min-h-[170px] overflow-hidden rounded-[26px] border border-[#e8dfd1] bg-[#f8f5ef] shadow-[0_8px_24px_rgba(93,72,42,0.065)]"
              >
                <Image
                  src={product.images[0]}
                  alt={product.name}
                  fill
                  quality={90}
                  sizes="
                      (max-width:639px) 100vw,
                      (max-width:1023px) 50vw,
                      38vw
                    "
                  className="object-cover object-right"
                />

                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-[linear-gradient(90deg,#faf8f4_0%,#faf8f4_47%,rgba(250,248,244,0.89)_61%,rgba(250,248,244,0.15)_100%)]"
                />

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-2.5 rounded-[20px] border border-white/80"
                />

                <div className="relative z-10 flex min-h-[170px] w-[67%] flex-col p-5 sm:w-[72%] lg:w-[66%] lg:p-4">
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-9 shrink-0 place-items-center rounded-[12px] border border-white bg-[#f2e9da] text-[#a77c3b] shadow-[2px_3px_7px_rgba(113,87,48,0.10),-2px_-2px_6px_#ffffff]">
                      <Icon size={17} strokeWidth={1.6} aria-hidden="true" />
                    </span>

                    <span className="text-[8px] font-bold uppercase tracking-[0.17em] text-[#a17a44]">
                      {label}
                    </span>
                  </div>

                  <div className="my-auto py-2">
                    <span className="text-[9px] font-semibold uppercase tracking-[0.12em] text-[#999084]">
                      {product.brand}
                    </span>

                    <h3 className="line-clamp-2 text-[18px]! font-extrabold! leading-[1.2]! tracking-[-0.035em]! text-[#292a25]">
                      {product.name}
                    </h3>

                    <p className="line-clamp-2 text-[10px] leading-[1.65] text-[#817b72]">
                      {description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <strong className="block text-[17px] font-extrabold tracking-[-0.035em] text-[#9d6d26]">
                        {money(product.price)}
                      </strong>

                      {sale > 0 && (
                        <span className="mt-1 block text-[9px] text-[#918a80]">Save {sale}%</span>
                      )}
                    </div>

                    <Button
                      href={`/product/${product.slug}`}
                      size="small"
                      className="rounded-full! bg-white/85! px-3.5! text-[10px]!"
                    >
                      View
                      <LuArrowRight size={12} aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                {index === 0 && (
                  <span className="absolute right-4 top-4 z-10 inline-flex items-center gap-1.5 rounded-full border border-white/90 bg-white/75 px-2.5 py-1.5 text-[8px] font-bold text-[#85632f] backdrop-blur-sm">
                    <LuShieldCheck size={12} aria-hidden="true" />
                    Premium
                  </span>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
