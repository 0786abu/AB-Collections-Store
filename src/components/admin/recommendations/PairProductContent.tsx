import Link from "next/link";
import { LuArrowUpRight } from "react-icons/lu";
import type { AdminProduct } from "../lib/types";
import { money } from "../lib/utils";
import ProductThumb from "../ui/ProductThumb";
import { Badge } from "../ui/Badge";

export default function PairProductContent({
  product,
  stock,
}: {
  product: AdminProduct;
  stock: number;
}) {
  return (
    <div className="mt-4 grid min-w-0 grid-cols-1 items-center gap-4 @[280px]:grid-cols-[minmax(0,.85fr)_minmax(0,1.15fr)]">
      {/* Image */}
      <ProductThumb
        src={product.images[0]}
        name={product.name}
        className="mx-auto aspect-square h-auto! w-full! max-w-[220px] rounded-[14px] @[280px]:mx-0"
        sizes="(max-width:767px) 220px, 240px"
      />

      {/* Content */}
      <div className="min-w-0">
        <p className="text-[9px] font-medium uppercase tracking-[0.12em] text-[#a28b66]">
          {product.brand} · {product.category}
        </p>

        <Link
          href={`/admin/products/${product.id}`}
          className="mt-2 block break-words text-[13px] font-semibold leading-6 text-[#35392f] hover:text-[#a77930]"
        >
          {product.name}
        </Link>

        <strong className="my-3 block break-words text-[22px] font-bold leading-tight tracking-[-0.025em] text-[#675437]">
          {money(product.price)}
        </strong>

        <div className="flex flex-wrap gap-1.5">
          <Badge
            tone={
              product.publication === "Published"
                ? "green"
                : "gray"
            }
          >
            {product.publication}
          </Badge>

          <Badge
            tone={
              stock <= 0
                ? "rose"
                : stock <= product.lowStock
                  ? "gold"
                  : "green"
            }
          >
            {stock} available
          </Badge>

          <Badge
            tone={product.bundleEligible ? "gold" : "gray"}
          >
            {product.bundleEligible
              ? "Bundle eligible"
              : "Not bundle eligible"}
          </Badge>
        </div>

        <Link
          href={`/admin/products/${product.id}`}
          className="mt-3 inline-flex items-center gap-1 text-[10px] font-medium text-[#a78951]"
        >
          View details
          <LuArrowUpRight size={12} />
        </Link>
      </div>
    </div>
  );
}