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
  const ids = o.lines.flatMap((line) =>
    line.kind === 'bundle'
      ? line.productIds
      : [line.productId],
  );

  const count = o.lines.reduce(
    (total, line) =>
      total +
      line.quantity *
        (line.kind === 'bundle' ? line.productIds.length : 1),
    0,
  );

  return (
    <article
      className="
        soft-panel flex min-w-0 flex-col
        items-stretch gap-4 p-4
        md:flex-row md:flex-nowrap md:items-center
      "
    >
      {/* Order information */}
      <div
        className={`
          min-w-0
          ${compact ? 'md:min-w-[100px]' : 'md:min-w-[140px]'}
        `}
      >
        <b className="block break-words text-xs">
          Order #{o.id}
        </b>

        <p className="muted mt-1 text-[10px]">
          Placed on{' '}
          {new Date(o.placedAt).toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            timeZone: 'Asia/Karachi',
          })}
        </p>

        <p className="muted mt-2 text-[9px]">
          {count} products
          {o.lines.some((line) => line.kind === 'bundle')
            ? ' · includes a bundle'
            : ''}
        </p>
      </div>

      {/* Product thumbnails */}
      <div className="flex min-w-0 gap-1 md:flex-1">
        {ids.slice(0, 3).map((id, index) => {
          const product = o.products.find(
            (product) => product.id === id,
          );

          if (!product) return null;

          return (
            <Image
              key={`${id}-${index}`}
              src={product.images[0]}
              alt={product.name}
              width={80}
              height={70}
              quality={90}
              className={`
                shrink-0 rounded-lg object-cover aspect-square
                ${
                  compact
                    ? 'w-12 max-md:h-12'
                    : 'w-[65px] max-md:h-[65px]'
                }
              `}
            />
          );
        })}
      </div>

      {/* Separate bottom row on mobile */}
      <div
        className="
          flex min-w-0 flex-wrap items-end
          justify-between gap-3
          border-t border-[#e8e1d6] pt-3
          md:contents
        "
      >
        <div className="min-w-0 md:min-w-[120px]">
          <OrderStatusBadge status={o.status} />

          <p className="muted mt-2 text-[9px]">
            Total
          </p>

          <b className="gold-text block text-base font-extrabold">
            {money(o.total)}
          </b>

          {o.isSample && (
            <span className="muted block text-[8px]">
              Sample order
            </span>
          )}
        </div>

        <div className="flex shrink-0 flex-col gap-2">
          <Button
            href={`/account/orders/${o.id}`}
            size="small"
          >
            {compact ? 'View' : 'View details'}
            <LuArrowRight size={13} />
          </Button>

          {o.status === 'Delivered' && onBuyAgain && (
            <button
              type="button"
              className="text-link text-[10px]!"
              onClick={onBuyAgain}
            >
              <LuRotateCcw size={12} />
              Buy again
            </button>
          )}
        </div>
      </div>
    </article>
  );
}