'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LuShoppingCart, LuHeart, LuUserRound, LuMenu, LuArrowRight } from 'react-icons/lu';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { setMobileMenu, setCartDrawer } from '@/redux/slices/uiSlice';
import Brand from './Brand';
import IconButton from '../ui/IconButton';
import Overlay from '../ui/Overlay';
import Button from '../ui/Button';
const links = [
  ['Home', '/'],
  ['Shop', '/shop'],
  ['About', '/about'],
  ['Contact', '/contact'],
  ['Bundle', '/build-a-bundle'],
];
export default function Navbar() {
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const menu = useAppSelector((s) => s.ui.mobileMenu);
  const hydrated = useAppSelector((s) => s.ui.hydrated);
  const lines = useAppSelector((s) => s.cart.lines);
  const wishlist = useAppSelector((s) => s.wishlist.ids);
  const count = lines.reduce(
    (n, l) => n + l.quantity * (l.kind === 'bundle' ? l.productIds.length : 1),
    0,
  );
  const active = (url: string) =>
    url === '/'
      ? pathname === '/'
      : url === '/shop'
        ? pathname.startsWith('/shop') || pathname.startsWith('/product')
        : pathname.startsWith(url);
  return (
    <header className="nav-shell">
      <div className="floating-nav">
        <Brand />
        <nav
          className="nav-desktop flex [@media(max-width:767px)]:hidden items-center gap-1"
          aria-label="Main navigation"
        >
          {links.map(([label, href]) => (
            <Link
              href={href}
              key={href}
              className={`nav-link ${active(href) ? 'active' : ''}`}
              aria-current={active(href) ? 'page' : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="nav-actions flex items-center justify-end gap-3 [@media(max-width:767px)]:gap-[6px] [@media(max-width:360px)]:gap-1">
          <IconButton
            label={`Open bag, ${hydrated ? count : 0} products`}
            onClick={() => dispatch(setCartDrawer(true))}
          >
            <LuShoppingCart size={21} />
            {hydrated && count > 0 && <span className="nav-badge">{count}</span>}
          </IconButton>
          <Link
            href="/wishlist"
            className="icon-button relative"
            title="Your wishlist"
            aria-label={`Wishlist, ${hydrated ? wishlist.length : 0} saved items`}
          >
            <LuHeart size={21} />

            {hydrated && wishlist.length > 0 && (
              <span className="nav-badge">{wishlist.length}</span>
            )}
          </Link>
          <Link
            href={user ? '/account' : '/login'}
            className="icon-button"
            title={user ? `${user.name} · Your account` : 'Sign in'}
            aria-label={user ? `${user.name} · Your account` : 'Sign in'}
          >
            <LuUserRound size={21} />
          </Link>
          <IconButton
            label="Open menu"
            className="md:hidden!"
            onClick={() => dispatch(setMobileMenu(true))}
          >
            <LuMenu size={19} />
          </IconButton>
        </div>
      </div>
      <Overlay
        drawer
        open={menu}
        onClose={() => dispatch(setMobileMenu(false))}
        title="Explore AB Collections"
      >
        <nav className="space-y-3">
          {links.map(([label, href]) => (
            <Link
              key={href}
              className={`neu-button w-full justify-between! ${active(href) ? 'gold' : ''}`}
              href={href}
              onClick={() => dispatch(setMobileMenu(false))}
            >
              {label}
              <LuArrowRight />
            </Link>
          ))}
        </nav>
        <div className="divider mt-7 pt-7">
          <Button
            href="/build-a-bundle"
            variant="gold"
            className="w-full"
            onClick={() => dispatch(setMobileMenu(false))}
          >
            Build your bundle <LuArrowRight />
          </Button>
          <p className="muted text-xs">Pick 2–5 essentials. Save up to 20%.</p>
        </div>
      </Overlay>
    </header>
  );
}
