import Image from "next/image";
import { LuPackage } from "react-icons/lu";
import { cx } from "../lib/utils";
export default function ProductThumb({
  src,
  name = "",
  className,
  cover = false,
}: {
  src?: string;
  name?: string;
  className?: string;
  cover?: boolean;
}) {
  return (
    <div
      className={cx(
        "relative size-12 shrink-0 overflow-hidden rounded-[12px] border border-[#eee9e1] bg-[#f8f6f2]",
        className,
      )}
    >
      {src ? (
        <Image
          src={src}
          alt={name}
          fill
          sizes="(max-width:767px) 40vw, 300px"
          quality={90}
          unoptimized={src.startsWith("data:")}
          className={cover ? "object-cover" : "object-contain"}
        />
      ) : (
        <LuPackage
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-[#b29975]"
          size={25}
        />
      )}
    </div>
  );
}
