import { LuCheck, LuTruck } from "react-icons/lu";
import type { AdminOrder } from "../lib/types";
import { ORDER_STEPS } from "../lib/types";
import { date, cx } from "../lib/utils";
import Panel, { panelTitle } from "../ui/Panel";
import { Badge } from "../ui/Badge";
export default function OrderTimeline({ order: o }: { order: AdminOrder }) {
  const current = ORDER_STEPS.indexOf(o.status);
  return (
    <Panel>
      <h2 className={panelTitle}>Order journey</h2>
      {o.status === "Cancelled" && (
        <div className="mt-4">
          <Badge tone="rose">This order has been cancelled.</Badge>
        </div>
      )}
      <ol className="relative mt-5 space-y-5">
        {o.milestones.map((step, i) => (
          <li key={step.label} className="relative flex gap-4">
            {i < o.milestones.length - 1 && (
              <span
                className={cx(
                  "absolute left-[15px] top-8 h-[calc(100%+12px)] w-px",
                  i < current ? "bg-[#cba15b]" : "bg-[#e1ddd5]",
                )}
              />
            )}
            <span
              className={cx(
                "relative z-10 grid size-8 shrink-0 place-items-center rounded-full border",
                i <= current
                  ? "border-[#c7a368] bg-gradient-to-br from-[#d5b579] to-[#a2742a] text-white shadow-sm"
                  : "border-[#ddd6c9] bg-white text-[#bcb5a7]",
              )}
            >
              {i <= current ? (
                i === current && o.status === "In transit" ? (
                  <LuTruck size={16} />
                ) : (
                  <LuCheck size={16} />
                )
              ) : (
                <span className="size-2 rounded-full bg-[#e4ddd1]" />
              )}
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <b className="text-[12px]">{step.label}</b>
                {i === current && <Badge tone="blue">Current</Badge>}
              </div>
              <p className="mt-1 text-[10px] text-[#8e877b]">
                {step.date ? date(step.date, true) : "Pending"}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </Panel>
  );
}
