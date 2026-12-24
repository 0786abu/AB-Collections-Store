'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { LogoutUser } from '@/redux/actions/authActions';
import { m, useReducedMotion, type Variants } from 'framer-motion';
import {
  LuHouse,
  LuChartNoAxesCombined,
  LuPackage,
  LuLink,
  LuTags,
  LuBoxes,
  LuTicket,
  LuClipboardList,
  LuCreditCard,
  LuUsers,
  LuLogOut,
  LuChevronLeft,
  LuX,
} from 'react-icons/lu';
import { cx } from '../lib/utils';
const links = [
  { label: 'Overview', href: '/admin', icon: LuHouse },
  { label: 'Reports', href: '/admin/reports', icon: LuChartNoAxesCombined },
  { label: 'Products', href: '/admin/products', icon: LuPackage },
  { label: 'Partner products', href: '/admin/partners', icon: LuLink },
  { label: 'Categories & brands', href: '/admin/catalog', icon: LuTags },
  { label: 'Inventory', href: '/admin/inventory', icon: LuBoxes },
  { label: 'Coupons', href: '/admin/coupons', icon: LuTicket },
  { label: 'Orders', href: '/admin/orders', icon: LuClipboardList },
  { label: 'Payments & delivery', href: '/admin/payments', icon: LuCreditCard },
  { label: 'Customers', href: '/admin/customers', icon: LuUsers },
];
export default function AdminSidebar({
  collapsed = false,
  onCollapse,
  mobile = false,
  onNavigate,
}: {
  collapsed?: boolean;
  onCollapse?: () => void;
  mobile?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const logoutloading = useAppSelector((state) => state.auth.logoutloading);
  const reduced = useReducedMotion();
  const active = (href: string) =>
    href === '/admin' ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  const list: Variants = {
    hidden: {},
    visible: { transition: { staggerChildren: reduced ? 0 : 0.025 } },
  };
  const item: Variants = {
    hidden: { opacity: 0, y: reduced ? 0 : 5 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.2 } },
  };
  return (
    <div className="relative flex h-full min-h-0 flex-col rounded-[28px] border border-[#eee9e0] bg-gradient-to-br from-white to-[#f8f5ef] px-3 pb-4 pt-6 shadow-[5px_7px_22px_#7f6b4d10,-5px_-5px_16px_#ffffff]">
      <div className={cx('mb-5 flex flex-col items-center px-2', collapsed ? 'py-2' : 'pb-2')}>
        <Link
          href="/admin"
          onClick={onNavigate}
          aria-label="AB Collections admin overview"
          className="text-center"
        >
          <span
            className={cx(
              'block font-serif font-normal leading-none tracking-[-0.12em] text-[#a77625]',
              collapsed ? 'text-[31px]' : 'text-[53px]',
            )}
          >
            AB
          </span>
          {!collapsed && (
            <>
              <span className="mt-2 block text-[13px] font-bold tracking-[0.1em] text-[#5a3b13]">
                AB COLLECTIONS
              </span>
              <span className="mt-1 block text-[10px] text-[#8a8172]">Commerce admin</span>
            </>
          )}
        </Link>
      </div>
      {mobile ? (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onNavigate}
          className="absolute right-3 top-3 grid size-8 place-items-center rounded-full border border-[#ede5d8] bg-white text-[#90652c]"
        >
          <LuX size={17} />
        </button>
      ) : (
        <button
          type="button"
          onClick={onCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="absolute -right-3 top-5 z-10 grid size-9 place-items-center rounded-full border border-[#ede5d8] bg-[#fdfbf7] text-[#936525] shadow-[2px_3px_8px_#85734f15]"
        >
          <m.span
            animate={{ rotate: collapsed ? 180 : 0 }}
            transition={{ duration: reduced ? 0 : 0.18 }}
          >
            <LuChevronLeft size={18} />
          </m.span>
        </button>
      )}
      <m.nav
        aria-label="Admin navigation"
        variants={list}
        initial="hidden"
        animate="visible"
        className="min-h-0 flex-1 space-y-1 overflow-y-auto py-1 [scrollbar-width:none]"
      >
        {links.map(({ label, href, icon: Icon }) => (
          <m.div
            key={href}
            variants={item}
            whileHover={reduced ? undefined : { x: 3 }}
            transition={{
              type: 'spring',
              stiffness: 420,
              damping: 29,
              mass: 0.55,
            }}
          >
            <Link
              href={href}
              onClick={onNavigate}
              aria-current={active(href) ? 'page' : undefined}
              title={collapsed ? label : undefined}
              className={cx(
                'relative flex min-h-10 items-center gap-3 rounded-[15px] px-3 py-2.5 text-[12px] transition-colors',
                active(href)
                  ? 'bg-gradient-to-r from-[#f3eada] to-[#f3eee5] font-semibold text-[#855519] shadow-[inset_0_1px_1px_#ffffffa0]'
                  : 'text-[#36382f] hover:bg-[#f3eee5]',
                collapsed && 'justify-center px-0',
              )}
            >
              <Icon size={19} strokeWidth={1.7} />
              {collapsed ? <span className="sr-only">{label}</span> : <span>{label}</span>}
              {active(href) && (
                <span className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full bg-[#b38b4d]" />
              )}
            </Link>
            {href === '/admin/products' && !collapsed && (
              <div className="my-1 ml-6 space-y-1 border-l border-[#e7dece] pl-3">
                {[
                  ['All products', '/admin/products'],
                  ['Add product', '/admin/products/new'],
                ].map(([name, url]) => (
                  <Link
                    key={url}
                    href={url}
                    onClick={onNavigate}
                    aria-current={pathname === url ? 'page' : undefined}
                    className={cx(
                      'flex min-h-8 items-center gap-2 rounded-xl px-2 text-[10px]',
                      pathname === url
                        ? 'bg-[#f4eee2] font-semibold text-[#876027]'
                        : 'text-[#888071]',
                    )}
                  >
                    <span
                      className={cx(
                        'size-1.5 rounded-full border border-current',
                        pathname === url && 'bg-current',
                      )}
                    />
                    {name}
                  </Link>
                ))}
              </div>
            )}
          </m.div>
        ))}
      </m.nav>
      <button
        type="button"
        onClick={() => dispatch(LogoutUser(router))}
        disabled={logoutloading}
        title={collapsed ? 'Leave admin workspace' : undefined}
        className={cx(
          'mt-4 flex min-h-10 items-center gap-3 border-t border-[#e7dfd1] px-3 pt-4 text-[#5b5144]',
          collapsed && 'justify-center px-0',
        )}
      >
        <LuLogOut size={19} />
        {!collapsed && <span>{logoutloading ? 'Signing out…' : 'Logout'}</span>}
      </button>
    </div>
  );
}
