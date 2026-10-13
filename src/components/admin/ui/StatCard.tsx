import type { IconType } from "react-icons";
import { LuArrowUpRight } from "react-icons/lu";
import Panel from "./Panel";
export default function StatCard({
  label,
  value,
  icon: Icon,
  caption,
  href,
}: {
  label: string;
  value: string | number;
  icon: IconType;
  caption?: string;
  href?: string;
}) {
  return (
    <Panel className="p-4! sm:p-5!">
      <div className="flex items-center gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-[#fbf2df] text-[#996621] shadow-[inset_-3px_-3px_8px_#ffffff,2px_2px_5px_#b9934e05]">
          <Icon size={23} strokeWidth={1.6} />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] text-[#696a62]">{label}</p>
          <strong className="mt-1 block break-words text-[25px] font-bold leading-tight tracking-[-0.03em] text-[#252822] xl:text-[29px]">
            {value}
          </strong>
        </div>
      </div>
      {caption && (
        <div className="mt-4 flex items-center justify-between rounded-xl bg-[#f8f6f2] px-3 py-2 text-[10px] text-[#88857c]">
          {caption}
          {href && (
            <a
              href={href}
              aria-label={`View ${label}`}
              className="text-[#9b702f]"
            >
              <LuArrowUpRight size={14} />
            </a>
          )}
        </div>
      )}
    </Panel>
  );
}
