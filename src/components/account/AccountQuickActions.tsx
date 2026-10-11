import Link from 'next/link';
import { LuMapPin, LuUserRound, LuHeart } from 'react-icons/lu';
export default function AccountQuickActions() {
  return (
    <div className="grid sm:grid-cols-3 gap-3 mt-5">
      {[
        {
          title: 'Manage addresses',
          text: 'Add or edit your saved addresses',
          href: '/account/addresses',
          icon: LuMapPin,
        },
        {
          title: 'Update profile',
          text: 'Manage your personal details',
          href: '/account/profile',
          icon: LuUserRound,
        },
        { title: 'Open wishlist', text: 'Your next essentials', href: '/wishlist', icon: LuHeart },
      ].map((s) => (
        <Link href={s.href} key={s.title} className="soft-panel p-4 flex gap-3 items-center">
          <s.icon className="gold-text" size={20} />
          <div>
            <b className="text-[10px]">{s.title}</b>
            <p className="muted text-[9px] mt-1">{s.text}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}
