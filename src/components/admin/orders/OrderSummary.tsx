import type { AdminOrder } from "../lib/types";
import { money } from "../lib/utils";
import Panel, { panelTitle } from "../ui/Panel";
export default function OrderSummary({ order: o }: { order: AdminOrder }) {
  const rows = [
    ["Original subtotal", o.subtotal + o.productSavings],
    ["Product savings", -o.productSavings],
    ["Bundle savings", -o.bundleSavings],
    [`Coupon${o.couponCode ? ` (${o.couponCode})` : ""}`, -o.couponSavings],
    [o.deliveryMethod + " delivery", o.delivery],
  ] as const;
  return (
    <Panel>
      <h2 className={panelTitle}>Order summary</h2>
      <dl className="mt-4 space-y-2.5">
        {rows.map(([label, amount]) => (
          <div key={label} className="flex justify-between gap-4 text-[12px]">
            <dt className="text-[#77766d]">{label}</dt>
            <dd
              className={
                amount < 0 ? "font-medium text-[#3a804c]" : "font-medium"
              }
            >
              {amount < 0 ? `−${money(Math.abs(amount))}` : money(amount)}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#eae2d5] pt-4">
        <b className="text-[14px]">Order total</b>
        <strong className="text-[26px] font-bold text-[#a0762c]">
          {money(o.total)}
        </strong>
      </div>
    </Panel>
  );
}
