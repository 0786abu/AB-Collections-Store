import { LuPackageSearch } from "react-icons/lu";
export default function EmptyState({
  title = "No matching results.",
  text = "Try another search or filter.",
}: {
  title?: string;
  text?: string;
}) {
  return (
    <div className="flex min-h-44 flex-col items-center justify-center gap-2 px-5 text-center">
      <span className="mb-2 grid size-12 place-items-center rounded-2xl bg-[#f8f2e6] text-[#a4824c]">
        <LuPackageSearch size={24} />
      </span>
      <b className="text-[13px] text-[#4c4b44]">{title}</b>
      <p className="text-[11px] text-[#908d83]">{text}</p>
    </div>
  );
}
