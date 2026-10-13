import Image from "next/image";
import { LuPackage } from "react-icons/lu";
import { cx } from "../lib/utils";

export default function ProductThumb({
  src,
  name = "",
  className,
  cover = false,
  sizes = "(max-width:767px) 40vw, 300px",
}: {
  src?: string;
  name?: string;
  className?: string;
  cover?: boolean;
  sizes?: string;
}) {
  return (
    <div
      className={cx(
        "relative size-12 shrink-0 overflow-hidden rounded-[12px]",
        className,
      )}
    >
      {src ? (
        <Image
          src={src}
          alt={name}
          fill
          quality={90}
          sizes={sizes}
          unoptimized={src.startsWith("data:")}
          className={cx(
            "object-center",
            cover ? "object-cover" : "object-contain",
          )}
        />
      ) : (
        <LuPackage
          size={25}
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-[#b29975]"
        />
      )}
    </div>
  );
}