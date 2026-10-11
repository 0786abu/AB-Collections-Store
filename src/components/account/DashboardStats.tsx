import Link from 'next/link';
import { LuPackage, LuTruck, LuHeart, LuArrowRight } from 'react-icons/lu';
export default function DashboardStats({
  orders,
  active,
  saved,
}: {
  orders: number;
  active: number;
  saved: number;
}) {
  const stats = [
    { title: 'Orders', count: orders, icon: LuPackage, href: '/account/orders' },
    { title: 'Active order', count: active, icon: LuTruck, href: '/account/orders?status=active' },
    { title: 'Saved items', count: saved, icon: LuHeart, href: '/wishlist' },
  ];
  return (
    <div className="grid grid-cols-3 gap-3 mb-6">
      {stats.map((s) => (
        <Link key={s.title} href={s.href} className="soft-panel p-4 flex items-center gap-3">
          <s.icon className="gold-text" size={24} />
          <div className="flex-1">
            <p className="muted text-[9px]">{s.title}</p>
            <b className="text-2xl font-extrabold">{s.count}</b>
          </div>
          <LuArrowRight size={14} className="gold-text hidden sm:block" />
        </Link>
      ))}
    </div>
  );
}
