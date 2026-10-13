"use client";
import { useEffect, useState } from "react";
import { LuLockKeyhole, LuGift, LuTruck, LuTags } from "react-icons/lu";
import { useAdminDispatch, useAdminSelector } from "@/redux/admin/hooks";
import { SaveCoupon } from "@/redux/admin/actions/adminActions";
import type { AdminCoupon } from "../lib/types";
import Panel, { panelTitle } from "../ui/Panel";
import { Field, Toggle } from "../ui/Fields";
import Button from "../ui/Button";
export default function CouponEditor({
  coupon,
  onSaved,
}: {
  coupon: AdminCoupon;
  onSaved: (id: string) => void;
}) {
  const dispatch = useAdminDispatch();
  const pending = useAdminSelector((s) => s.admin.pending.coupon);
  const [form, setForm] = useState(coupon);
  useEffect(() => setForm(coupon), [coupon]);
  return (
    <Panel>
      <h2 className={`${panelTitle} mb-4`}>
        {form.id ? `Edit ${form.code}` : "Create coupon"}
      </h2>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const c = { ...form, id: form.id || crypto.randomUUID() };
          if (await dispatch(SaveCoupon(c))) onSaved(c.id);
        }}
        className="space-y-4"
      >
        <Field
          label="Coupon code"
          required
          minLength={3}
          maxLength={24}
          value={form.code}
          onChange={(e) =>
            setForm({ ...form, code: e.target.value.toUpperCase() })
          }
        />
        <div className="grid grid-cols-2 gap-3">
          <Field
            label="Discount (%)"
            type="number"
            required
            min="0.01"
            max="100"
            step="0.01"
            value={form.percent}
            onChange={(e) =>
              setForm({ ...form, percent: Number(e.target.value) })
            }
          />
          <Field
            label="Minimum eligible amount"
            type="number"
            required
            min="0"
            step="0.01"
            value={form.minimumEligible}
            onChange={(e) =>
              setForm({ ...form, minimumEligible: Number(e.target.value) })
            }
          />
          <Field
            label="Expiry date"
            type="date"
            value={form.expiresAt}
            onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
          />
          <Field
            label="Total usage limit"
            type="number"
            required
            min={Math.max(1, form.used)}
            step="1"
            value={form.usageLimit}
            onChange={(e) =>
              setForm({ ...form, usageLimit: Number(e.target.value) })
            }
          />
          <Field
            label="Per-customer limit"
            type="number"
            required
            min="1"
            step="1"
            value={form.perCustomer}
            onChange={(e) =>
              setForm({ ...form, perCustomer: Number(e.target.value) })
            }
          />
        </div>
        <Toggle
          label="Active"
          checked={form.active}
          onChange={(active) => setForm({ ...form, active })}
        />
        <Button
          type="submit"
          variant="gold"
          className="w-full"
          loading={pending}
        >
          Save coupon
        </Button>
      </form>
      <div className="mt-5 rounded-[17px] border border-[#ecdfc6] bg-[#faf4e8] p-4">
        <h3 className="mb-3 text-[13px]! font-semibold!">Eligibility rules</h3>
        <div className="space-y-3">
          {[
            {
              text: "Full-price individual products only",
              icon: LuLockKeyhole,
            },
            { text: "Excludes discounted products", icon: LuTags },
            { text: "Excludes bundles", icon: LuGift },
            { text: "Excludes delivery charges", icon: LuTruck },
          ].map((r) => (
            <div
              key={r.text}
              className="flex items-center gap-2.5 text-[10px] leading-5 text-[#8a744e]"
            >
              <r.icon size={16} className="shrink-0" />
              {r.text}
            </div>
          ))}
        </div>
      </div>
    </Panel>
  );
}
