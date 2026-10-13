import {
  LuArrowUpRight,
  LuCheck,
  LuGift,
  LuBoxes,
  LuSparkles,
  LuStar,
  LuCrown,
} from "react-icons/lu";
import type { AdminProduct, AdminState } from "../../lib/types";
import {
  availableStock,
  date,
  reservedStock,
  cx,
} from "../../lib/utils";
import Panel, { panelTitle } from "../../ui/Panel";
import Button from "../../ui/Button";
import { Badge } from "../../ui/Badge";
import type { getProductActivity } from "./productDetailData";

export default function ProductDetailOverview({
  product: p,
  state,
  activity,
  onAdjust,
}: {
  product: AdminProduct;
  state: AdminState;
  activity: ReturnType<typeof getProductActivity>;
  onAdjust: () => void;
}) {
  const available = availableStock(state, p);
  const reserved = reservedStock(state.orders, p.id);
  const specs = Object.entries(p.specs);

  const placements = [
    {
      label: "New arrivals",
      active: p.newArrival,
      icon: LuSparkles,
    },
    {
      label: "Best sellers",
      active: p.bestSeller,
      icon: LuStar,
    },
    {
      label: "Premium picks",
      active: p.premium,
      icon: LuCrown,
    },
    {
      label: "Bundle eligible",
      active: p.bundleEligible,
      icon: LuGift,
    },
  ];

  return (
    <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-5">
        <Panel>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[9px] uppercase tracking-[0.17em] text-[#ab8d58]">
                Product identity
              </span>
              <h3 className={`${panelTitle} mt-1`}>
                Every detail, considered.
              </h3>
            </div>
            <Badge tone="gray">
              {specs.length} specifications
            </Badge>
          </div>

          <p className="text-[12px] leading-6 text-[#89877d]">
            {p.description || "No description added yet."}
          </p>

          {!!specs.length && (
            <dl className="mt-5 overflow-hidden rounded-[15px] border border-[#eee8dd]">
              {specs.map(([key, value], i) => (
                <div
                  key={key}
                  className={cx(
                    "grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] gap-3 px-4 py-3 text-[11px] leading-5",
                    i % 2 === 0 && "bg-[#faf8f4]",
                    i > 0 && "border-t border-[#f0ebe3]",
                  )}
                >
                  <dt className="break-words text-[#969080]">
                    {key}
                  </dt>
                  <dd className="break-words font-medium text-[#4f5147]">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {!!p.tags.length && (
            <div className="mt-4 flex flex-wrap gap-2">
              {p.tags.map((tag, i) => (
                <Badge key={`${tag}-${i}`} tone="gray">
                  {tag}
                </Badge>
              ))}
            </div>
          )}
        </Panel>

        <Panel>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className={panelTitle}>Catalog information</h3>
            <Button
              href={`/admin/products/${p.id}/edit`}
              variant="quiet"
              small
            >
              Edit <LuArrowUpRight size={13} />
            </Button>
          </div>

          <dl className="grid min-w-0 gap-4 sm:grid-cols-2">
            {[
              ["Brand", p.brand],
              ["Category", p.category],
              ["Condition", p.condition],
              ["SKU", p.sku],
              ["Product slug", p.slug],
              [
                "Added",
                p.createdAt ? date(p.createdAt) : "Not saved yet",
              ],
            ].map(([key, value]) => (
              <div key={key} className="min-w-0">
                <dt className="text-[9px] uppercase tracking-[0.12em] text-[#a59578]">
                  {key}
                </dt>
                <dd className="mt-1 break-words text-[11px] leading-5 text-[#505346]">
                  {value || "—"}
                </dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>

      <div className="min-w-0 space-y-5">
        <Panel>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className={panelTitle}>
              Stock & availability
            </h3>
            <LuBoxes
              size={20}
              className="text-[#ad8b4e]"
            />
          </div>

          <div className="grid grid-cols-3 divide-x divide-[#e9e1d1] rounded-[15px] bg-[#faf7f1] py-4">
            {[
              ["Physical", p.stock],
              ["Reserved", reserved],
              ["Available", available],
            ].map(([label, value]) => (
              <div key={label} className="min-w-0 px-2 text-center">
                <b className="block text-[24px] leading-tight text-[#9c7130]">
                  {value}
                </b>
                <span className="mt-1 block text-[9px] text-[#998b74]">
                  {label}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[10px]">
            <span className="text-[#948b7d]">
              Low-stock threshold: {p.lowStock}
            </span>
            <Badge
              tone={
                available <= 0
                  ? "rose"
                  : available <= p.lowStock
                    ? "gold"
                    : "green"
              }
              dot
            >
              {available <= 0
                ? "Out of stock"
                : available <= p.lowStock
                  ? "Low stock"
                  : "In stock"}
            </Badge>
          </div>

          <p className="mt-3 text-[10px] leading-5 text-[#9a9182]">
            Open orders reserve stock. Delivered orders reduce
            physical stock.
          </p>

          <Button
            onClick={onAdjust}
            small
            className="mt-4 w-full"
          >
            <LuBoxes size={14} />
            Adjust stock
            <LuArrowUpRight size={13} />
          </Button>
        </Panel>

        <Panel>
          <h3 className={`${panelTitle} mb-3`}>
            Collection placement
          </h3>

          <div className="space-y-2">
            {placements.map(({ label, active, icon: Icon }) => (
              <div
                key={label}
                className="flex items-center gap-3 rounded-xl border border-[#eee7dc] px-3 py-2.5 text-[11px]"
              >
                <Icon
                  size={16}
                  className="text-[#b08c50]"
                />
                <span className="flex-1 text-[#777367]">
                  {label}
                </span>
                <span
                  className={cx(
                    "grid size-5 place-items-center rounded-full",
                    active
                      ? "bg-[#f2e7d2] text-[#a4772f]"
                      : "bg-[#f1f0ec] text-[#c6c2b8]",
                  )}
                >
                  {active ? (
                    <LuCheck size={12} />
                  ) : (
                    <span className="h-px w-2 bg-current" />
                  )}
                </span>
                <span className="sr-only">
                  {active ? "Enabled" : "Disabled"}
                </span>
              </div>
            ))}
          </div>
        </Panel>

        <Panel>
          <h3 className={`${panelTitle} mb-3`}>
            Recent stock activity
          </h3>

          {activity.adjustments.length ? (
            <div className="divide-y divide-[#eee8dd]">
              {activity.adjustments.slice(0, 4).map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-start justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <b className="block text-[11px] text-[#666459]">
                      {entry.reason}
                    </b>
                    <p className="mt-1 text-[9px] text-[#a0937e]">
                      {date(entry.date)} · {entry.by}
                    </p>
                    {entry.note && (
                      <p className="mt-1 break-words text-[10px] leading-5 text-[#938d80]">
                        {entry.note}
                      </p>
                    )}
                  </div>
                  <Badge tone={entry.delta > 0 ? "green" : "rose"}>
                    {entry.delta > 0 ? "+" : ""}
                    {entry.delta}
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[11px] leading-6 text-[#9b9182]">
              No stock adjustments recorded for this product.
            </p>
          )}
        </Panel>
      </div>
    </div>
  );
}