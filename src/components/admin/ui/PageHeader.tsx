import type { ReactNode } from "react";
import Link from "next/link";
export default function PageHeader({
  title,
  subtitle,
  section = "Admin",
  actions,
}: {
  title: string;
  subtitle?: string;
  section?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-6 min-w-0">
      <div className="mb-3 flex items-center gap-2 text-[11px] text-[#8a887f]">
        <Link href="/admin" className="hover:text-[#98692a]">
          Admin
        </Link>
        <span>/</span>
        <span>{section}</span>
      </div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[26px]! font-bold! leading-[1.2]! tracking-[-0.045em]! text-[#20241f] sm:text-[32px]! xl:text-[36px]!">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-2 text-[12px] leading-6 text-[#818178] sm:text-[14px]">
              {subtitle}
            </p>
          )}
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2 sm:pt-1">
            {actions}
          </div>
        )}
      </div>
    </header>
  );
}
