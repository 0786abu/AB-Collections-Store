"use client";
import { LuPencil, LuCopy, LuTrash2 } from "react-icons/lu";
import toast from "react-hot-toast";
import type { AdminCoupon } from "../lib/types";
import { couponStatus, money } from "../lib/utils";
import { StatusBadge } from "../ui/Badge";
import { Toggle } from "../ui/Fields";
import Button from "../ui/Button";
export default function CouponCard({
  coupon: c,
  onEdit,
  onToggle,
  onDelete,
  disabled,
}: {
  coupon: AdminCoupon;
  onEdit: () => void;
  onToggle: (active: boolean) => void;
  onDelete: () => void;
  disabled?: boolean;
}) {
  return (
    <article className="relative flex min-w-0 overflow-hidden rounded-[19px] border border-[#eadcc4] bg-gradient-to-br from-[#fffcf7] to-white shadow-[0_4px_14px_#9a7d4d0a]">
      <div className="flex w-[27%] shrink-0 flex-col items-center justify-center border-r border-dashed border-[#dfc89f] bg-[#fbf4e8] p-3">
        <strong className="text-[30px] font-bold leading-none text-[#95621e] sm:text-[41px]">
          {c.percent}%
        </strong>
        <b className="mt-2 text-[12px] text-[#9c712f]">OFF</b>
      </div>
      <div className="min-w-0 flex-1 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="break-all text-[17px]! font-bold! leading-6!">
            {c.code}
          </h2>
          <StatusBadge status={couponStatus(c)} />
        </div>
        <p className="mt-2 text-[11px] text-[#958673]">
          Full-price individual products
        </p>
        <p className="mt-3 text-[10px] text-[#958673]">
          Minimum eligible amount: {money(c.minimumEligible)}
        </p>
        <p className="mt-1 text-[10px] text-[#958673]">
          Usage: {c.used} of {c.usageLimit}
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <Toggle
            label={c.active ? "Active" : "Paused"}
            checked={c.active}
            onChange={onToggle}
            disabled={disabled}
          />
          <div className="flex gap-1">
            <Button
              small
              aria-label={`Copy ${c.code}`}
              onClick={async () => {
                if (!navigator.clipboard) return toast(c.code);
                try {
                  await navigator.clipboard.writeText(c.code);
                  toast.success("Coupon copied");
                } catch {
                  toast(c.code);
                }
              }}
            >
              <LuCopy size={13} />
            </Button>
            <Button small aria-label={`Edit ${c.code}`} onClick={onEdit}>
              <LuPencil size={13} />
            </Button>
            <Button small aria-label={`Remove ${c.code}`} onClick={onDelete}>
              <LuTrash2 size={13} />
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}
