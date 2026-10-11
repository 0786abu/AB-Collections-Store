import type { ButtonHTMLAttributes, ReactNode } from 'react';
export default function IconButton({
  label,
  children,
  className = '',
  small = false,
  active = false,
  gold = false,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  children: ReactNode;
  small?: boolean;
  active?: boolean;
  gold?: boolean;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={`icon-button ${small ? 'small' : ''} ${active ? 'active' : ''} ${gold ? 'gold' : ''} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
