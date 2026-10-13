"use client";

import toast from "react-hot-toast";
import {
  LuCheck,
  LuCopy,
  LuGift,
  LuTicket,
  LuPencil,
  LuArrowUpRight,
} from "react-icons/lu";
import type { AdminProduct } from "../../lib/types";
import { isSale, money, salePercent } from "../../lib/utils";
import { Badge, StatusBadge } from "../../ui/Badge";
import Button from "../../ui/Button";

export default function ProductDetailSummary({
  product: p,
}: {
  product: AdminProduct;
}) {
  const discounted = isSale(p);

  async function copySku() {
    try {
      await navigator.clipboard.writeText(p.sku);
      toast.success("SKU copied.");
    } catch {
      toast.error(
        "Clipboard unavailable. Select and copy the SKU.",
      );
    }
  }

  return (
    <div className="flex min-w-0 flex-col justify-center py-1 sm:py-3">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <StatusBadge status={p.publication} />
        <Badge tone="gray">{p.condition}</Badge>
        {p.premium && <Badge>Premium pick</Badge>}
      </div>

      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#a8864d]">
        {p.brand} · {p.category}
      </p>

      <h2 className="mt-3 break-words text-[24px]! font-bold! leading-[1.2]! tracking-[-0.04em]! text-[#2d3028] sm:text-[30px]!">
        {p.name}
      </h2>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] text-[#999080]">
        <span>SKU: {p.sku}</span>
        <button
          type="button"
          aria-label={`Copy SKU ${p.sku}`}
          onClick={copySku}
          className="grid size-6 place-items-center rounded-lg bg-[#f8f3e9] text-[#ab884b] hover:bg-[#efe5d3]"
        >
          <LuCopy size={12} />
        </button>
      </div>

      <p className="mt-4 text-[12px] leading-6 text-[#8b877c]">
        {p.description ||
          "Add a product description from the editor."}
      </p>

      <div className="my-5 rounded-[18px] border border-[#ebdfc7] bg-gradient-to-br from-[#fdf9f0] to-[#f7efe0] p-4 shadow-[inset_0_1px_1px_#ffffff,0_3px_9px_#8b714e05]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[10px] uppercase tracking-[0.13em] text-[#a58e68]">
            Selling price
          </span>
          {discounted && <Badge>Save {salePercent(p)}%</Badge>}
        </div>

        <div className="mt-2 flex flex-wrap items-baseline gap-3">
          <strong className="break-words text-[28px] font-bold leading-tight tracking-[-0.04em] text-[#9d6d25] sm:text-[32px]">
            {money(p.price)}
          </strong>
          {discounted && (
            <span className="text-[12px] text-[#a59880] line-through">
              {money(p.originalPrice!)}
            </span>
          )}
        </div>

        {discounted && (
          <p className="mt-2 text-[10px] text-[#a18d6a]">
            {money(p.originalPrice! - p.price)} product discount
            already included.
          </p>
        )}
      </div>

      <div className="space-y-3">
        {Object.entries(p.specs)
          .slice(0, 3)
          .map(([key, value]) => (
            <div
              key={key}
              className="flex min-w-0 items-start gap-2 text-[11px] leading-5"
            >
              <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-[#f3ede1] text-[#a98446]">
                <LuCheck size={10} />
              </span>
              <span className="min-w-0 break-words">
                <span className="text-[#999080]">{key}:</span>{" "}
                {value}
              </span>
            </div>
          ))}
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#eae3d5] px-2.5 py-1.5 text-[9px] text-[#92805f]">
          <LuGift size={12} />
          {p.bundleEligible
            ? "Bundle eligible"
            : "Individual purchase"}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#eae3d5] px-2.5 py-1.5 text-[9px] text-[#92805f]">
          <LuTicket size={12} />
          {discounted
            ? "Coupon excluded"
            : "Full-price coupon eligible"}
        </span>
      </div>

      <div className="mt-6 flex flex-wrap gap-2 border-t border-[#eee8dc] pt-4">
        <Button
          href={`/admin/products/${p.id}/edit`}
          variant="gold"
          small
        >
          <LuPencil size={14} />
          Edit details
        </Button>
        <Button
          href={`/admin/partners?product=${encodeURIComponent(p.id)}`}
          small
        >
          Manage pairing
          <LuArrowUpRight size={14} />
        </Button>
      </div>
    </div>
  );
}