import Link from 'next/link';
import {
  LuArrowUpRight,
  LuArrowRight,
  LuLayers,
  LuMessagesSquare,
  LuMail,
} from 'react-icons/lu';
import Brand from './Brand';
import Newsletter from './Newsletter';

const groups = [
  {
    title: 'Shop',
    links: [
      ['All products', '/shop'],
      ['New arrivals', '/shop?collection=new'],
      ['Best sellers', '/shop?collection=best'],
      ['Premium picks', '/shop?collection=premium'],
      ['Offers', '/shop?deals=true'],
    ],
  },
  {
    title: 'Customer care',
    links: [
      ['Help me choose', '/contact'],
      ['FAQs', '/help'],
      ['Track order', '/account/orders'],
      ['Contact us', '/contact'],
    ],
  },
  {
    title: 'Explore',
    links: [
      ['Build a bundle', '/build-a-bundle'],
      ['Product Comparison', '/compare'],
      ['Our story', '/about'],
      ['Your wishlist', '/wishlist'],
      ['My account', '/account'],
    ],
  },
];

const focus =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b38b4d] focus-visible:ring-offset-4 focus-visible:ring-offset-[#f7f5f0]';

export default function Footer() {
  return (
    <footer className="relative isolate mt-12 bg-[#f7f5f0] text-[#35362f] sm:mt-16">
      {/* Fine gold edge */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#c5a472]/60 to-transparent"
      />

      <div className="container relative">
        {/* Compact editorial introduction */}
        <div className="flex flex-col gap-6 border-b border-[#e4dfd5] py-8 sm:flex-row sm:items-center sm:justify-between sm:py-10">
          <div>
            <span className="mb-2 flex items-center gap-2.5 text-[9px] font-bold uppercase tracking-[0.24em] text-[#94703c]">
              <span className="h-px w-7 bg-[#b38b4d]" />
              Considered essentials
            </span>

            <h2 className="text-[27px]! font-semibold! leading-[1.2]! tracking-[-0.04em] sm:text-[36px]!">
              Small upgrades.
              <span className="text-[#a27b42]"> Better everyday.</span>
            </h2>
          </div>

          <Link
            href="/shop"
            className={`group inline-flex w-fit shrink-0 items-center gap-5 rounded-full border border-white/90 bg-[#f7f5f0] py-2 pl-5 pr-2 text-xs font-semibold shadow-[6px_6px_14px_#dedbd4,-6px_-6px_14px_#ffffff] transition-shadow duration-200 hover:shadow-[3px_3px_8px_#dedbd4,-3px_-3px_8px_#ffffff] ${focus}`}
          >
            Find your next essential
            <span className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-[#ddc298] to-[#b38b4d] text-white shadow-[inset_0_1px_1px_#ffffff70,2px_3px_7px_#b38b4d30]">
              <LuArrowUpRight
                size={17}
                aria-hidden="true"
                className="transition-transform duration-200 motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5"
              />
            </span>
          </Link>
        </div>

        {/* Main footer */}
        <div className="grid min-w-0 grid-cols-1 gap-9 py-9 sm:gap-10 lg:grid-cols-12 lg:gap-8 lg:py-12">
          {/* Brand */}
          <div className="min-w-0 lg:col-span-3">
            <Brand compact />

            <p className="mt-5 max-w-[270px] text-[13px] leading-7 text-[#77776d]">
              Everyday accessories, thoughtfully chosen to bring a little more
              ease to the way you charge, connect and carry.
            </p>

            <Link
              href="/contact"
              className={`group mt-5 inline-flex items-center gap-3 rounded-xl text-xs font-semibold text-[#806238] ${focus}`}
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-[14px] border border-white/90 bg-[#f7f5f0] shadow-[4px_4px_9px_#e0ddd6,-4px_-4px_9px_#ffffff]">
                <LuMessagesSquare size={18} aria-hidden="true" />
              </span>

              <span>
                A little help choosing?
                <span className="mt-1 block text-[10px] font-normal text-[#77776d]">
                  Let’s find your perfect fit.
                </span>
              </span>

              <LuArrowUpRight
                size={15}
                aria-hidden="true"
                className="transition-transform duration-200 motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5"
              />
            </Link>
          </div>

          {/* Navigation */}
          <nav
            aria-label="Footer navigation"
            className="grid min-w-0 grid-cols-2 gap-x-5 gap-y-7 min-[400px]:grid-cols-3 lg:col-span-5 lg:pt-1"
          >
            {groups.map((group) => (
              <div key={group.title} className="min-w-0">
                <h3 className="mb-4 text-[11px]! font-bold! tracking-wide text-[#45463e]">
                  {group.title}
                </h3>

                <ul className="space-y-1">
                  {group.links.map(([label, href]) => (
                    <li key={label}>
                      <Link
                        href={href}
                        className={`group inline-flex min-h-9 items-center gap-1.5 rounded-md py-1 text-[12px] leading-5 text-[#77776d] transition-colors duration-200 hover:text-[#926c34] ${focus}`}
                      >
                        <span>{label}</span>

                        <LuArrowUpRight
                          size={12}
                          aria-hidden="true"
                          className="shrink-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>

          {/* Newsletter: keeps the existing form and submit logic */}
          <div className="min-w-0 lg:col-span-4">
            <div className="relative rounded-[26px] border border-white/90 bg-[#f7f5f0] p-5 shadow-[8px_8px_22px_#dedbd4,-8px_-8px_22px_#ffffff] sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-[14px] bg-[#f7f5f0] text-[#a27b42] shadow-[inset_3px_3px_7px_#dedbd4,inset_-3px_-3px_7px_#ffffff]">
                  <LuMail size={18} aria-hidden="true" />
                </span>

                <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#94703c]">
                  Stay in the loop
                </span>
              </div>

              <div
                className="
                  [&_h4]:text-[20px]!
                  [&_h4]:font-semibold!
                  [&_h4]:tracking-tight
                  [&_p]:mt-2!
                  [&_p]:text-xs!
                  [&_p]:leading-6!
                  [&_p]:text-[#77776d]!
                  [&_form]:mt-5!
                  [&_form]:min-w-0
                  [&_form]:rounded-2xl!
                  [&_form]:border-white/70!
                  [&_form]:bg-[#f2f0eb]!
                  [&_form]:p-2!
                  [&_form]:pl-3!
                  [&_form]:shadow-[inset_3px_3px_7px_#dedbd4,inset_-3px_-3px_7px_#ffffff]!
                  [&_form:focus-within]:outline
                  [&_form:focus-within]:outline-2
                  [&_form:focus-within]:outline-offset-2
                  [&_form:focus-within]:outline-[#b38b4d]
                  [&_form>svg]:shrink-0
                  [&_input]:w-full
                  [&_input]:text-[11px]!
                  [&_button]:h-10!
                  [&_button]:w-10!
                  [&_button]:shrink-0
                  [&_button]:rounded-xl!
                "
              >
                <Newsletter />
              </div>
            </div>
          </div>
        </div>

        {/* Bundle shortcut */}
        <Link
          href="/build-a-bundle"
          className={`group mb-8 flex items-center gap-3 rounded-[20px] border border-white/80 bg-[#f2f0e9] p-4 shadow-[inset_3px_3px_8px_#e2ded5,inset_-3px_-3px_8px_#ffffff] sm:gap-4 sm:px-5 ${focus}`}
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-white/80 bg-[#f8f6f0] text-[#a27b42] shadow-[3px_3px_7px_#dfdbd1,-3px_-3px_7px_#ffffff]">
            <LuLayers size={18} aria-hidden="true" />
          </span>

          <div className="min-w-0 flex-1 sm:flex sm:items-center sm:gap-4">
            <span className="block text-[13px] font-semibold">
              Your setup. Your combination.
            </span>
            <span className="mt-1 block text-[11px] leading-5 text-[#77776d] sm:mt-0">
              Bring your everyday essentials together in one bundle.
            </span>
          </div>

          <span className="hidden text-[11px] font-semibold text-[#926c34] sm:block">
            Build your bundle
          </span>

          <LuArrowRight
            size={17}
            aria-hidden="true"
            className="shrink-0 text-[#926c34] transition-transform duration-200 motion-safe:group-hover:translate-x-1"
          />
        </Link>

        {/* Legal */}
        <div className="flex flex-col gap-4 border-t border-[#e4dfd5] py-5 text-[10px] leading-5 text-[#77776d] md:flex-row md:items-center md:justify-between">
          <p>
            © {new Date().getFullYear()} AB Collections. All rights reserved.
          </p>

          <nav
            aria-label="Legal"
            className="flex flex-wrap items-center gap-x-5 gap-y-2"
          >
            <Link
              href="/privacy"
              className={`rounded-sm transition-colors hover:text-[#926c34] ${focus}`}
            >
              Privacy policy
            </Link>
            <span aria-hidden="true" className="size-0.5 rounded-full bg-[#b9b1a2]" />
            <Link
              href="/terms"
              className={`rounded-sm transition-colors hover:text-[#926c34] ${focus}`}
            >
              Terms of service
            </Link>
          </nav>

          <span className="text-[#94703c]">
            Designed for your everyday.
          </span>
        </div>
      </div>
    </footer>
  );
}