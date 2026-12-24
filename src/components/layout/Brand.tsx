import Link from 'next/link';
export default function Brand({ compact = false }: { compact?: boolean }) {
  const gradientId = compact ? 'ab-gold-footer' : 'ab-gold-header';
  return (
    <Link href="/" aria-label="AB Collections home" className={`flex items-center gap-3 shrink-0 ${compact ? '' : '[@media(max-width:767px)]:gap-2'}`}>
      <svg
        width={compact ? 32 : 41}
        height={compact ? 37 : 44}
        viewBox="0 0 46 50"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#e6bb76" />
            <stop offset=".55" stopColor="#b38b4d" />
            <stop offset="1" stopColor="#85591e" />
          </linearGradient>
        </defs>
        <path
          d="M3 43 19 5h7l16 38h-8l-4-10H15l-4 10Zm15-17h9l-4.5-12Z"
          fill={`url(#${gradientId})`}
        />
        <path
          d="M34 7h6c6 0 8 7 3 10 7 5 3 15-3 15h-6v-6h5c3 0 4-5 0-5h-5v-5h4c3 0 3-4 0-4h-4Z"
          fill={`url(#${gradientId})`}
          opacity=".8"
        />
      </svg>
      <span>
        <span className="brand-name block">AB COLLECTIONS</span>
        <span className="brand-caption block mt-0.5">— Everyday essentials —</span>
      </span>
    </Link>
  );
}
