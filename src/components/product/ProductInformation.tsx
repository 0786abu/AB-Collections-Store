'use client';

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import Image from 'next/image';
import {
  LuArrowRight,
  LuCheck,
  LuCircleHelp,
  LuFileText,
  LuPackage,
  LuStar,
  LuStore,
  LuTruck,
  LuZap,
} from 'react-icons/lu';
import type { Product } from '@/types';
import { money } from '@/lib/money';
import Button from '../ui/Button';
import ReviewsSection from './ReviewsSection';

const tabs = [
  { id: 'overview', label: 'Overview', icon: LuPackage },
  { id: 'specifications', label: 'Specifications', icon: LuFileText },
  { id: 'reviews', label: 'Reviews', icon: LuStar },
  { id: 'delivery', label: 'Delivery options', icon: LuTruck },
] as const;

type TabId = (typeof tabs)[number]['id'];

const deliveryOptions = [
  {
    title: 'Standard delivery',
    price: 250,
    icon: LuTruck,
    text: 'Choose standard delivery for your order at checkout.',
  },
  {
    title: 'Express delivery',
    price: 450,
    icon: LuZap,
    text: 'Choose the express option when reviewing your order.',
  },
  {
    title: 'Collection',
    price: 0,
    icon: LuStore,
    text: 'Collect your order without a delivery charge.',
  },
];

const surface =
  'rounded-[20px] border border-[#eae2d6] bg-[#faf8f4] p-5 sm:p-6';

const iconSurface = `
  grid size-11 shrink-0 place-items-center
  rounded-[14px] border border-white
  bg-[#f4ecdf] text-[#a77c3d]
  shadow-[inset_2px_2px_5px_#98734415,inset_-2px_-2px_6px_#ffffff]
`;

function ContentHeading({
  eyebrow,
  title,
  text,
}: {
  eyebrow: string;
  title: string;
  text: string;
}) {
  return (
    <div className="mb-5">
      <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#a77e42]">
        {eyebrow}
      </span>

      <h2
        className="
          mt-2 text-[22px]! font-extrabold!
          leading-tight! tracking-[-0.035em]!
          text-[#35362f] sm:text-[25px]!
        "
      >
        {title}
      </h2>

      <p className="mt-3 whitespace-pre-line text-[12px] leading-[1.85] text-[#827c72] sm:text-[13px]">
        {text}
      </p>
    </div>
  );
}

export default function ProductInformation({
  product: p,
}: {
  product: Product;
}) {
  const [tab, setTab] = useState<TabId>('overview');
  const id = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const specs = Object.entries(p.specs);

  // Existing #reviews links also open the Reviews tab.
  useEffect(() => {
    setTab('overview');

    let frame = 0;

    const openReviews = () => {
      if (window.location.hash !== '#reviews') return;

      setTab('reviews');
      cancelAnimationFrame(frame);

      frame = requestAnimationFrame(() => {
        document
          .getElementById('reviews')
          ?.scrollIntoView({ block: 'start' });
      });
    };

    openReviews();
    window.addEventListener('hashchange', openReviews);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', openReviews);
    };
  }, [p.id]);

  function selectTab(next: TabId) {
    setTab(next);

    if (next !== 'reviews' && window.location.hash === '#reviews') {
      window.history.replaceState(
        window.history.state,
        '',
        window.location.pathname + window.location.search,
      );
    }
  }

  function handleKeys(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    let next = index;

    if (event.key === 'ArrowRight') {
      next = (index + 1) % tabs.length;
    } else if (event.key === 'ArrowLeft') {
      next = (index - 1 + tabs.length) % tabs.length;
    } else if (event.key === 'Home') {
      next = 0;
    } else if (event.key === 'End') {
      next = tabs.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    selectTab(tabs[next].id);
    tabRefs.current[next]?.focus();
  }

  return (
    <section
      className="
        mt-8 overflow-hidden rounded-[26px]
        border border-[#eae2d6] bg-white
        shadow-[0_8px_26px_rgba(96,75,44,0.04)]
      "
    >
      {/* Responsive tab navigation */}
      <div className="border-b border-[#ece4d8] bg-[#f8f5ef] p-2 sm:p-3">
        <div
          role="tablist"
          aria-label="Product information"
          aria-orientation="horizontal"
          className="
            flex gap-1.5 overflow-x-auto
            [scrollbar-width:none]
            [&::-webkit-scrollbar]:hidden
          "
        >
          {tabs.map(({ id: key, label, icon: Icon }, index) => (
            <button
              key={key}
              ref={(node) => {
                tabRefs.current[index] = node;
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${key}`}
              aria-controls={`${id}-panel-${key}`}
              aria-selected={tab === key}
              tabIndex={tab === key ? 0 : -1}
              onClick={() => selectTab(key)}
              onKeyDown={(event) => handleKeys(event, index)}
              className={`
                flex min-h-11 min-w-max flex-1
                items-center justify-center gap-2
                rounded-full border px-4
                text-[11px] font-semibold sm:text-[12px]
                transition-colors
                focus-visible:outline-2
                focus-visible:outline-offset-[-2px]
                focus-visible:outline-[#b38b4d]
                ${
                  tab === key
                    ? 'border-[#e4d0ae] bg-white text-[#9e7332] shadow-[2px_3px_8px_#8f734418,-2px_-2px_7px_#ffffff]'
                    : 'border-transparent text-[#8b8376] hover:bg-white/60 hover:text-[#5d513d]'
                }
              `}
            >
              <Icon size={15} strokeWidth={1.7} aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 sm:p-6 lg:p-8">
        {/* OVERVIEW */}
        <section
          role="tabpanel"
          id={`${id}-panel-overview`}
          aria-labelledby={`${id}-tab-overview`}
          hidden={tab !== 'overview'}
          tabIndex={0}
          className="focus-visible:outline-[#b38b4d]"
        >
          <div className="grid items-start gap-6 lg:grid-cols-[1.05fr_1fr] lg:gap-8">
            <div>
              <ContentHeading
                eyebrow="A closer look"
                title={p.name}
                text={p.description}
              />

              {p.tags.length > 0 && (
                <div className="mb-6 flex flex-wrap gap-2">
                  {p.tags.map((tag) => (
                    <span
                      key={tag}
                      className="
                        inline-flex items-center gap-1.5
                        rounded-full border border-[#e8dcc8]
                        bg-[#fbf6ec] px-3 py-1.5
                        text-[10px] font-medium text-[#937143]
                      "
                    >
                      <LuCheck size={12} aria-hidden="true" />
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {[
                  ['Brand', p.brand],
                  ['Condition', p.condition],
                  ['Category', p.category],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="rounded-2xl border border-[#eee7dc] bg-[#faf8f4] p-4"
                  >
                    <dt className="text-[9px] uppercase tracking-[0.12em] text-[#958b7a]">
                      {label}
                    </dt>

                    <dd className="mt-2 text-[12px] font-semibold text-[#47463d]">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>

              {p.condition === 'Pre-owned' && (
                <p className="mt-4 rounded-xl border border-[#eadcc3] bg-[#fcf6eb] p-4 text-[11px] leading-relaxed text-[#947444]">
                  This item is pre-owned. Contact us for details about
                  wear or included accessories before choosing.
                </p>
              )}
            </div>

            <figure className="m-0! overflow-hidden rounded-[22px] border border-[#e9e0d3] bg-[#f7f4ee]">
              <div className="relative aspect-[1.3]">
                <Image
                  src={p.images[3]}
                  alt={`${p.name}, product detail view`}
                  fill
                  sizes="(max-width:1023px) 90vw, 500px"
                  quality={90}
                  className="object-contain p-3"
                />
              </div>

              <figcaption className="border-t border-white bg-white/75 p-5">
                <span className="text-[9px] font-bold uppercase tracking-[0.17em] text-[#a67e43]">
                  Thoughtfully chosen
                </span>

                <p className="mt-2 text-[18px] font-bold tracking-[-0.03em] text-[#424138]">
                  Small details. Better everyday.
                </p>

                <p className="mt-2 text-[11px] leading-relaxed text-[#888074]">
                  A closer look at the essentials for your daily setup.
                </p>
              </figcaption>
            </figure>
          </div>
        </section>

        {/* SPECIFICATIONS */}
        <section
          role="tabpanel"
          id={`${id}-panel-specifications`}
          aria-labelledby={`${id}-tab-specifications`}
          hidden={tab !== 'specifications'}
          tabIndex={0}
          className="focus-visible:outline-[#b38b4d]"
        >
          <ContentHeading
            eyebrow="Specifications"
            title="The details that matter."
            text="Compare the listed specifications with your device and everyday needs."
          />

          <div className="grid items-start gap-5 lg:grid-cols-[1.5fr_0.7fr]">
            <dl className="overflow-hidden rounded-[20px] border border-[#e9e1d5]">
              {specs.length ? (
                specs.map(([key, value], index) => (
                  <div
                    key={key}
                    className={`
                      grid grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]
                      gap-4 px-4 py-4 sm:px-5
                      ${index ? 'border-t border-[#eee7dc]' : ''}
                      ${index % 2 === 0 ? 'bg-[#faf8f4]' : 'bg-white'}
                    `}
                  >
                    <dt className="wrap-break-word text-[11px] leading-relaxed text-[#8a8173] sm:text-[12px]">
                      {key}
                    </dt>

                    <dd className="wrap-break-word text-[11px] font-semibold leading-relaxed text-[#4a463d] sm:text-[12px]">
                      {value}
                    </dd>
                  </div>
                ))
              ) : (
                <div className="p-5 text-[12px] text-[#827c72]">
                  Contact us for this product’s specifications.
                </div>
              )}
            </dl>

            <aside className={surface}>
              <span className={iconSurface}>
                <LuCircleHelp size={21} aria-hidden="true" />
              </span>

              <h3 className="mt-4 text-[17px]! font-bold! text-[#414138]">
                Before you choose.
              </h3>

              <ul className="m-0! mt-4! list-none space-y-3 p-0!">
                {[
                  'Check your device model.',
                  'Match the connector and ports.',
                  'Compare power requirements.',
                ].map((text) => (
                  <li
                    key={text}
                    className="flex items-start gap-2 text-[11px] leading-relaxed text-[#847b6d]"
                  >
                    <LuCheck
                      size={13}
                      className="mt-0.5 shrink-0 text-[#ae8343]"
                      aria-hidden="true"
                    />
                    {text}
                  </li>
                ))}
              </ul>
            </aside>
          </div>
        </section>

        {/* REVIEWS — existing Redux review component */}
        <section
          role="tabpanel"
          id={`${id}-panel-reviews`}
          aria-labelledby={`${id}-tab-reviews`}
          hidden={tab !== 'reviews'}
          tabIndex={0}
          className="
            focus-visible:outline-[#b38b4d]
            [&>section]:mt-0
            [&>section]:scroll-mt-28
          "
        >
          <ReviewsSection key={p.id} product={p} />
        </section>

        {/* DELIVERY */}
        <section
          role="tabpanel"
          id={`${id}-panel-delivery`}
          aria-labelledby={`${id}-tab-delivery`}
          hidden={tab !== 'delivery'}
          tabIndex={0}
          className="focus-visible:outline-[#b38b4d]"
        >
          <ContentHeading
            eyebrow="Delivery & collection"
            title="Choose how it reaches you."
            text="Select your delivery option at checkout. Charges are separate from product prices and bundle savings."
          />

          <div className="grid gap-4 md:grid-cols-3 mb-6!">
            {deliveryOptions.map(({ title, price, icon: Icon, text }) => (
              <article
                key={title}
                className={`${surface} flex flex-col`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className={iconSurface}>
                    <Icon
                      size={21}
                      strokeWidth={1.6}
                      aria-hidden="true"
                    />
                  </span>

                  <span className="text-[10px] font-semibold text-[#a27a3c]">
                    {price === 0 ? 'No delivery fee' : money(price)}
                  </span>
                </div>

                <h3 className="mt-5 text-[17px]! font-bold! tracking-[-0.025em]! text-[#414138]">
                  {title}
                </h3>

                <p className="mt-3 text-[11px] leading-[1.8] text-[#8b8173]">
                  {text}
                </p>

                <span className="mt-auto pt-5 text-[9px] font-semibold uppercase tracking-[0.12em] text-[#b19b7c]">
                  Select at checkout
                </span>
              </article>
            ))}
          </div>

          <p className="mt-5 rounded-xl border border-[#eee5d6] bg-[#fdfaf5] px-4 py-3 text-[11px] leading-relaxed text-[#887b67]">
            Delivery charges are not reduced by product discounts,
            bundle savings or coupons. Review your delivery selection
            and total at checkout.
          </p>
        </section>

        {/* Contextual help */}
        {tab !== 'reviews' && (
          <div
            className="
              mt-6 flex flex-col gap-4
              rounded-[20px] border border-[#e9dfce]
              bg-[linear-gradient(120deg,#faf6ee,#fffdf9)]
              p-4 sm:flex-row sm:items-center
              sm:justify-between sm:p-5
            "
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className={iconSurface}>
                <LuCircleHelp size={21} aria-hidden="true" />
              </span>

              <div>
                <h3 className="text-[14px]! font-bold! text-[#49453b]">
                  Need help choosing?
                </h3>

                <p className="mt-1 text-[11px] leading-relaxed text-[#8a8071]">
                  Tell us your device model and the accessory you need.
                </p>
              </div>
            </div>

            <Button
              href="/contact"
              size="small"
              variant="gold"
              className="
                min-h-10 shrink-0 justify-center!
                rounded-full! px-4! max-sm:w-full
              "
            >
              Ask us <LuArrowRight size={14} aria-hidden="true" />
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}