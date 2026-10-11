import Link from 'next/link';
import type { ButtonHTMLAttributes, ReactNode, MouseEventHandler } from 'react';
type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'gold' | 'dark' | 'ghost' | 'light';
  size?: 'small' | 'normal';
  href?: string;
  children: ReactNode;
};
export default function Button({
  variant = 'light',
  size = 'normal',
  className = '',
  href,
  children,
  ...props
}: Props) {
  const classes = `neu-button ${variant === 'light' ? '' : variant} ${size === 'small' ? 'small' : ''} ${className}`;
  if (href)
    return (
      <Link
        href={href}
        className={classes}
        onClick={props.onClick as unknown as MouseEventHandler<HTMLAnchorElement>}
      >
        {children}
      </Link>
    );
  return (
    <button type="button" className={classes} {...props}>
      {children}
    </button>
  );
}
