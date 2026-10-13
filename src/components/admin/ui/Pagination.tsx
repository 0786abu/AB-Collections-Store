"use client";
import { LuChevronLeft, LuChevronRight } from "react-icons/lu";
import Button from "./Button";
export default function Pagination({
  count,
  page,
  size,
  onChange,
}: {
  count: number;
  page: number;
  size: number;
  onChange: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(count / size));
  const current = Math.min(page, pages);
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#f0ede7] pt-4">
      <span className="text-[11px] text-[#89877e]">
        {count
          ? `Showing ${(current - 1) * size + 1}–${Math.min(current * size, count)} of ${count}`
          : "No results"}
      </span>
      <div className="flex items-center gap-1.5">
        <Button
          small
          disabled={current <= 1}
          onClick={() => onChange(current - 1)}
          aria-label="Previous page"
          className="size-9 min-h-9! px-0!"
        >
          <LuChevronLeft size={14} />
        </Button>
        <span className="grid size-9 place-items-center rounded-xl bg-[#b68a43] text-[11px] font-semibold text-white">
          {current}
        </span>
        <span className="px-1 text-[10px] text-[#8a857b]">of {pages}</span>
        <Button
          small
          disabled={current >= pages}
          onClick={() => onChange(current + 1)}
          aria-label="Next page"
          className="size-9 min-h-9! px-0!"
        >
          <LuChevronRight size={14} />
        </Button>
      </div>
    </div>
  );
}
