import Link from 'next/link';
import { LuArrowRight } from 'react-icons/lu';
export default function SectionHeading({
  eyebrow,
  title,
  href,
  label,
  children,
}: {
  eyebrow?: string;
  title: string;
  href?: string;
  label?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="section-header">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h2>{title}</h2>
      </div>
      {children ??
        (href && (
          <Link className="text-link" href={href}>
            {label ?? 'View all'} <LuArrowRight size={16} />
          </Link>
        ))}
    </div>
  );
}
