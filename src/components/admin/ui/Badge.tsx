import type { ReactNode } from "react";
import { cx } from "../lib/utils";
const tones = {
  gold: "bg-[#fff2dc] text-[#996424]",
  green: "bg-[#e8f8ed] text-[#287e43]",
  blue: "bg-[#edf4ff] text-[#426c9d]",
  rose: "bg-[#fff0ee] text-[#a74c43]",
  gray: "bg-[#f1f0ed] text-[#78766f]",
};
export function Badge({
  children,
  tone = "gold",
  dot = false,
  className,
}: {
  children: ReactNode;
  tone?: keyof typeof tones;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cx(
        "inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-medium leading-4",
        tones[tone],
        className,
      )}
    >
      {dot && <span className="size-1.5 shrink-0 rounded-full bg-current" />}
      {children}
    </span>
  );
}
export function StatusBadge({ status }: { status: string }) {
  const tone = [
    "Published",
    "Active",
    "Paid",
    "Delivered",
    "Confirmed",
    "In stock",
  ].includes(status)
    ? "green"
    : [
          "Draft",
          "Order placed",
          "Pending",
          "Low stock",
          "Awaiting verification",
          "Awaiting collection",
          "Paused",
        ].includes(status)
      ? "gold"
      : ["Cancelled", "Rejected", "Out of stock", "Inactive"].includes(status)
        ? "rose"
        : ["Packed", "In transit"].includes(status)
          ? "blue"
          : "gray";
  return (
    <Badge tone={tone} dot>
      {status}
    </Badge>
  );
}
