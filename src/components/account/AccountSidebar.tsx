'use client';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LuHouse, LuShoppingBag, LuMapPin, LuUserRound, LuHeart, LuLogOut } from 'react-icons/lu';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { LogoutUser } from '@/redux/actions/authActions';
import { sampleUser } from '@/data/account';
const links = [
  ['Overview', '/account', LuHouse],
  ['My orders', '/account/orders', LuShoppingBag],
  ['Addresses', '/account/addresses', LuMapPin],
  ['My profile', '/account/profile', LuUserRound],
  ['Wishlist', '/wishlist', LuHeart],
] as const;
export default function AccountSidebar() {
  const path = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user ?? s.auth.sampleuser) ?? sampleUser;
  return (
    <aside className="account-sidebar">
      <div className="account-user">
        <div className="flex items-center gap-3">
          <span className="w-14 h-14 rounded-full bg-[#f2e8d7] flex items-center justify-center gold-text font-extrabold text-lg overflow-hidden">
            {user.avatar ? (
              <Image
                src={user.avatar}
                alt={user.name}
                width={56}
                height={56}
                unoptimized
                className="w-full h-full object-cover"
              />
            ) : (
              user.name
                .split(' ')
                .map((n) => n[0])
                .join('')
                .slice(0, 2)
            )}
          </span>
          <div>
            <b className="text-sm">{user.name}</b>
            <p className="text-[10px] muted">
              {user.id === 'sample-user' ? 'Sample account' : 'Your account'}
            </p>
        <p className="muted text-[10px] font-bold mt-2 truncate">{user.email}</p>
          </div>
        </div>
      </div>
      <nav className="account-nav" aria-label="Account navigation">
        {links.map(([label, href, Icon]) => {
          const active = href === '/account' ? path === href : path.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={active ? 'active' : ''}
              aria-current={active ? 'page' : undefined}
            >
              <Icon size={20} />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="account-signout divider mt-9 pt-5">
        <button
          className="text-xs flex gap-3 items-center pl-4"
          onClick={() => dispatch(LogoutUser(router))}
        >
          <LuLogOut size={20} />
          Sign out
        </button>
      </div>
    </aside>
  );
}
