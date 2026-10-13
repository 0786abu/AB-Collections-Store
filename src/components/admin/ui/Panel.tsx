import type { HTMLAttributes } from "react";
import { cx } from "../lib/utils";
export default function Panel({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...props}
      className={cx(
        "min-w-0 rounded-[22px] border border-[#eee9e1] bg-white p-5 shadow-[0_3px_18px_#6f5b3d0a] sm:p-6",
        className,
      )}
    />
  );
}
export const panelTitle =
  "text-[16px]! font-bold! leading-6! tracking-[-0.025em]! text-[#252722]";
