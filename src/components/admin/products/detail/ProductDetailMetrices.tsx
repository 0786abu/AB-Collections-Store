import {
  LuBoxes,
  LuPackageCheck,
  LuClipboardList,
  LuStar,
} from "react-icons/lu";
import type { AdminProduct, AdminState } from "../../lib/types";
import { availableStock } from "../../lib/utils";
import Panel from "../../ui/Panel";
import type { getProductActivity } from "./productDetailData";

export default function ProductDetailMetrics({
  product,
  state,
  activity,
}: {
  product: AdminProduct;
  state: AdminState;
  activity: ReturnType<typeof getProductActivity>;
}) {
  const cards = [
    {
      label: "Available units",
      value: availableStock(state, product),
      note: "After reserved stock",
      icon: LuBoxes,
    },
    {
      label: "Delivered units",
      value: activity.deliveredUnits,
      note: "Delivered orders only",
      icon: LuPackageCheck,
    },
    {
      label: "Product orders",
      value: activity.orders.length,
      note: "Includes bundle orders",
      icon: LuClipboardList,
    },
    {
      label: "Published rating",
      value:
        activity.rating === null
          ? "—"
          : `${activity.rating.toFixed(1)} / 5`,
      note: "Published feedback only",
      icon: LuStar,
    },
  ];

  return (
    <div className="mb-5 grid min-w-0 grid-cols-2 gap-3 xl:grid-cols-4">
      {cards.map(({ label, value, note, icon: Icon }) => (
        <Panel
          key={label}
          className="min-w-0 p-3! sm:p-4!"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="pt-1 text-[10px] leading-5 text-[#93866f]">
              {label}
            </span>
            <span className="grid size-8 shrink-0 place-items-center rounded-xl border border-white bg-[#f8efde] text-[#b08949] shadow-[inset_0_1px_2px_#ffffff]">
              <Icon size={16} strokeWidth={1.6} />
            </span>
          </div>

          <strong className="mt-3 block break-words text-[24px] font-bold leading-tight tracking-[-0.035em] text-[#62533b] sm:text-[28px]">
            {value}
          </strong>
          <span className="mt-1 block text-[9px] leading-5 text-[#afa087]">
            {note}
          </span>
        </Panel>
      ))}
    </div>
  );
}