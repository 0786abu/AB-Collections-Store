"use client";
import { cx } from "../lib/utils";
export default function Tabs<T extends string>({
  items,
  value,
  onChange,
}: {
  items: readonly T[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Page sections"
      className="flex min-w-0 gap-1 overflow-x-auto rounded-[15px] border border-[#eee9e1] bg-[#fbfaf8] p-1 [scrollbar-width:none]"
    >
      {items.map((item) => (
        <button
          key={item}
          type="button"
          aria-pressed={value === item}
          onClick={() => onChange(item)}
          className={cx(
            "min-h-10 shrink-0 whitespace-nowrap rounded-xl px-4 text-[11px]! font-medium! transition-colors",
            value === item
              ? "bg-[#f5ecd9] text-[#865a23] shadow-[inset_0_1px_1px_#ffffff,0_1px_4px_#92754b0b]"
              : "text-[#79776f] hover:bg-[#f2eee6]",
          )}
        >
          {item}
        </button>
      ))}
    </div>
  );
}
