'use client';
import Link from 'next/link';
import { LuLoaderCircle } from 'react-icons/lu';
import type { ButtonHTMLAttributes } from 'react';
import { cx } from '../lib/utils';
type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  href?: string;
  variant?: 'gold' | 'light' | 'quiet' | 'danger';
  loading?: boolean;
  small?: boolean;
};
export default function Button({
  href,
  variant = 'light',
  loading,
  small,
  className,
  children,
  ...props
}: Props) {
  const classes = cx(
    'inline-flex shrink-0 items-center justify-center gap-2 rounded-[14px] border px-4 text-[12px]! font-semibold! leading-5! transition-[box-shadow,transform,background-color] duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#b38b4d] disabled:pointer-events-none disabled:opacity-50 motion-safe:active:scale-[0.98]',
    small ? 'min-h-9 py-1.5' : 'min-h-11 py-2.5',
    variant === 'gold'
      ? 'border-[#c19a5a] bg-gradient-to-br from-[#d0ac6b] via-[#b88a3d] to-[#95630f] text-white shadow-[0_5px_12px_#a8792626,inset_0_1px_1px_#ffffff66] hover:shadow-[0_7px_18px_#a8792638]'
      : variant === 'quiet'
        ? 'border-transparent bg-transparent text-[#906627] hover:bg-[#f5efe3]'
        : variant === 'danger'
          ? 'border-[#edd5d1] bg-[#fff7f5] text-[#a83f36] hover:bg-[#ffece8]'
          : 'border-[#ece6dc] bg-gradient-to-br from-white to-[#faf8f4] text-[#34332e] shadow-[3px_4px_10px_#8b714e0a,-3px_-3px_8px_#ffffff] hover:bg-[#f8f4ed]',
    className,
  );
  if (href)
    return (
      <Link href={href} className={classes} aria-label={props['aria-label']} title={props.title}>
        {children}
      </Link>
    );
  return (
    <button type="button" {...props} disabled={props.disabled || loading} className={classes}>
      {loading && <LuLoaderCircle className="animate-spin" size={15} aria-hidden="true" />}
      {children}
    </button>
  );
}
