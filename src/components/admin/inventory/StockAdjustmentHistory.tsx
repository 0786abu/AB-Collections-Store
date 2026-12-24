'use client';
import { useEffect } from 'react';
import { useAdminDispatch, useAdminSelector } from '@/redux/admin/hooks';
import { GetStockAdjustments } from '@/redux/admin/actions/inventoryActions';
import { date } from '../lib/utils';
import Panel, { panelTitle } from '../ui/Panel';
import Button from '../ui/Button';
import Pagination from '../ui/Pagination';
import ProductThumb from '../ui/ProductThumb';
export default function StockAdjustmentHistory({
  productId = '',
  compact = false,
}: {
  productId?: string;
  compact?: boolean;
}) {
  const dispatch = useAdminDispatch();
  const state = useAdminSelector((s) => s.admin);
  const history = state.stockHistory;
  const loading =
    history.loading ||
    history.productId !== productId ||
    (!history.requestId && !history.total && !history.error);
  const rows = history.productId === productId ? state.adjustments : [];
  useEffect(() => {
    void dispatch(GetStockAdjustments(1, productId));
  }, [dispatch, productId]);
  return (
    <Panel>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className={panelTitle}>
          {compact ? 'Recent stock activity' : 'Stock adjustment history'}
        </h2>
        <span className="text-xs text-[#978a75]">
          {history.productId === productId ? history.total : 0} adjustments
        </span>
      </div>
      {history.error && (
        <p role="alert" className="mb-4 text-xs text-red-700">
          {history.error}{' '}
          <Button small onClick={() => dispatch(GetStockAdjustments(history.page, productId))}>
            Try again
          </Button>
        </p>
      )}
      {loading ? (
        <div role="status" aria-label="Loading stock history" className="space-y-3">
          {Array.from({ length: compact ? 3 : 4 }, (_, index) => (
            <div key={index} className="h-20 rounded-xl bg-[#f8f4ec] motion-safe:animate-pulse" />
          ))}
        </div>
      ) : rows.length ? (
        <div className="divide-y divide-[#eee7dc]">
          {(compact ? rows.slice(0, 4) : rows).map((entry) => (
            <article key={entry.id} className="flex min-w-0 items-start gap-3 py-4 first:pt-0">
              <ProductThumb
                src={state.products.find((product) => product.id === entry.productId)?.images[0]}
                name={entry.productName}
                className="size-10 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <b className="block break-words text-xs leading-5">{entry.productName}</b>
                <p className="mt-1 text-[11px] text-[#9b773b]">
                  {entry.beforeStock} → {entry.afterStock} units{' '}
                  <span className={entry.delta > 0 ? 'text-[#3d814e]' : 'text-[#b55a44]'}>
                    ({entry.delta > 0 ? '+' : ''}
                    {entry.delta})
                  </span>
                </p>
                <p className="mt-1 text-[10px] leading-5 text-[#978a75]">
                  {entry.reason} · {date(entry.date, true)} · {entry.by}
                </p>
                {entry.note && (
                  <p className="mt-1 break-words text-[11px] leading-5 text-[#978a75]">
                    {entry.note}
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        !history.error && (
          <p className="py-6 text-center text-xs text-[#978a75]">
            No stock adjustments recorded yet.
          </p>
        )
      )}
      {!compact && (
        <Pagination
          count={history.productId === productId ? history.total : 0}
          page={history.page}
          size={10}
          onChange={(page) => {
            if (!loading) void dispatch(GetStockAdjustments(page, productId));
          }}
        />
      )}
    </Panel>
  );
}
