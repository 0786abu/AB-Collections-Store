import { LuGift } from 'react-icons/lu';
import type { AdminOrder } from '../lib/types';
import { money } from '../lib/utils';
import Panel, { panelTitle } from '../ui/Panel';
import ProductThumb from '../ui/ProductThumb';
import { Badge } from '../ui/Badge';
export default function OrderItems({ order: o }: { order: AdminOrder }) {
  return (
    <Panel>
      <h2 className={panelTitle}>Order items</h2>
      <div className="mt-4 space-y-3">
        {o.lines.map((line) => {
          if (line.kind === 'product') {
            const p = (o.lineProducts?.[line.id] || o.products).find(
              (p) => p.id === line.productId,
            );
            const discount = o.details?.find((d) => d.id === line.id);
            return (
              <div
                key={line.id}
                className="flex flex-wrap items-center gap-3 rounded-xl border border-[#f0eae1] p-3"
              >
                <ProductThumb src={p?.images[0]} name={p?.name} />
                <div className="min-w-0 flex-1">
                  <b className="block text-[12px]">{p?.name ?? 'Archived product'}</b>
                  <p className="text-[10px] text-[#938a7a]">
                    {line.quantity} × {money(p?.price ?? 0)}
                  </p>
                  {!!discount?.couponSavings && (
                    <p className="text-xs text-green-700">
                      Coupon {o.couponCode}: −{money(discount.couponSavings)}
                    </p>
                  )}
                  {p?.originalPrice && p.originalPrice > p.price && (
                    <p className="text-xs">
                      Sale {Math.round((1 - p.price / p.originalPrice) * 100)}% · Coupon excluded
                    </p>
                  )}
                </div>
                <b className="text-[12px]">
                  {money(discount?.total ?? (p?.price ?? 0) * line.quantity)}
                </b>
              </div>
            );
          }
          const totals = o.bundleDetails?.[line.id];
          return (
            <div
              key={line.id}
              className="rounded-[18px] border border-[#efdfc4] bg-[#fcf7ed] p-3 sm:p-4"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <LuGift size={25} className="text-[#a5782e]" />
                  <div>
                    <b className="block text-[12px]">{line.name}</b>
                    <p className="text-[10px] text-[#8a7c67]">
                      {line.productIds.length} products · Quantity {line.quantity}
                      {totals ? ` · ${totals.percent}% saving` : ''}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <strong className="block text-[16px] text-[#9e6d21]">
                    {money(totals?.total ?? 0)}
                  </strong>
                  <Badge>Coupon excluded</Badge>
                </div>
              </div>
              <div className="space-y-2">
                {line.productIds.map((id) => {
                  const p = (o.lineProducts?.[line.id] || o.products).find((p) => p.id === id);
                  return (
                    <div
                      key={id}
                      className="flex items-center gap-3 rounded-xl border border-white bg-white/80 p-2"
                    >
                      <ProductThumb src={p?.images[0]} name={p?.name} className="size-10" />
                      <span className="min-w-0 flex-1 text-[11px]">
                        {p?.name ?? 'Archived product'}
                      </span>
                      <b className="shrink-0 text-[11px]">
                        {money((p?.price ?? 0) * line.quantity)}
                      </b>
                    </div>
                  );
                })}
              </div>
              {totals && (
                <div className="mt-3 flex flex-wrap justify-between gap-2 text-[10px] text-[#8b7b62]">
                  <span>Bundle subtotal {money(totals.subtotal)}</span>
                  <span className="text-[#377846]">You save {money(totals.savings)}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Panel>
  );
}
