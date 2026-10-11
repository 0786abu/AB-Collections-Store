import Image from 'next/image';
import { LuArrowRight, LuRotateCcw } from 'react-icons/lu';
import type { Order } from '@/types';
import { money } from '@/lib/money';
import OrderStatusBadge from './OrderStatusBadge';
import Button from '../ui/Button';
export default function OrderCard({
  order: o,
  compact = false,
  onBuyAgain,
}: {
  order: Order;
  compact?: boolean;
  onBuyAgain?: () => void;
}) {
  const ids = o.lines.flatMap((l) => (l.kind === 'bundle' ? l.productIds : [l.productId]));
  const count = o.lines.reduce(
    (s, l) => s + l.quantity * (l.kind === 'bundle' ? l.productIds.length : 1),
    0,
  );
  return (
    <article className="soft-panel p-4 flex flex-wrap sm:flex-nowrap items-center gap-4">
      <div className={compact ? 'min-w-[100px]' : 'min-w-[140px]'}>
        <b className="text-xs">Order #{o.id}</b>
        <p className="muted text-[10px] mt-1">
          Placed on{' '}
          {new Date(o.placedAt).toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            timeZone: 'Asia/Karachi',
          })}
        </p>
        <p className="muted text-[9px] mt-2">
          {count} products {o.lines.some((l) => l.kind === 'bundle') ? '· includes a bundle' : ''}
        </p>
      </div>
      <div className="flex gap-1 flex-1">
        {ids.slice(0, 3).map((id, i) => {
          const p = o.products.find((p) => p.id === id);
          return (
            p && (
              <Image
                key={`${id}-${i}`}
                src={p.images[0]}
                alt={p.name}
                width={80}
                height={70}
                className={`rounded-lg object-cover aspect-square ${compact ? 'w-12' : 'w-[65px]'}`}
                quality={90}
              />
            )
          );
        })}
      </div>
      <div className="min-w-[120px]">
        <OrderStatusBadge status={o.status} />
        <p className="text-[9px] muted mt-2">Total</p>
        <b className="gold-text font-extrabold text-base">{money(o.total)}</b>
        {o.isSample && <span className="muted text-[8px] block">Sample order</span>}
      </div>
      <div className="flex flex-col gap-2">
        <Button href={`/account/orders/${o.id}`} size="small">
          {compact ? 'View' : 'View details'} <LuArrowRight size={13} />
        </Button>
        {o.status === 'Delivered' && onBuyAgain && (
          <button className="text-link text-[10px]!" onClick={onBuyAgain}>
            <LuRotateCcw size={12} />
            Buy again
          </button>
        )}
      </div>
    </article>
  );
}
