"use client";
import { useState } from "react";
import { useAdminDispatch, useAdminSelector } from "@/redux/admin/hooks";
import { SaveTiers } from "@/redux/admin/actions/adminActions";
import Panel, { panelTitle } from "../ui/Panel";
import { Field } from "../ui/Fields";
import Button from "../ui/Button";
export default function BundleTiersEditor({
  editable = false,
}: {
  editable?: boolean;
}) {
  const state = useAdminSelector((s) => s.admin);
  const dispatch = useAdminDispatch();
  const [tiers, setTiers] = useState(state.tiers);
  const display = editable ? tiers : state.tiers;
  return (
    <Panel>
      <h2 className={`${panelTitle} mb-4`}>Bundle savings</h2>
      <div className="space-y-3">
        {display.map((tier, i) => (
          <div
            key={tier.count}
            className="flex items-center gap-3 rounded-[16px] border border-[#eee5d6] p-3"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#d6b77a] to-[#ad7f31] text-[15px] font-semibold text-white shadow-sm">
              {tier.count}
            </span>
            <div className="min-w-0 flex-1">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-[11px]">{tier.count} products</span>
                {editable ? (
                  <Field
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    value={tier.percent}
                    aria-label={`${tier.count} product discount`}
                    className="min-h-8! w-20! py-1!"
                    onChange={(e) =>
                      setTiers(
                        tiers.map((t, index) =>
                          index === i
                            ? { ...t, percent: Number(e.target.value) }
                            : t,
                        ),
                      )
                    }
                  />
                ) : (
                  <b className="text-[11px] text-[#9f7434]">
                    {tier.percent}% saving
                  </b>
                )}
              </div>
              <svg
                viewBox="0 0 200 9"
                className="h-2 w-full"
                aria-hidden="true"
              >
                <rect width="200" height="9" rx="4.5" fill="#f0ebe1" />
                <rect
                  width={Math.max(0, Math.min(200, tier.percent * 4))}
                  height="9"
                  rx="4.5"
                  fill="#c7a168"
                />
              </svg>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-4 rounded-xl bg-[#f9f4e9] p-3 text-[10px] leading-5 text-[#a18c6b]">
        Choose 2–5 different eligible products. Coupons do not apply to bundles.
      </p>
      {editable && (
        <Button
          variant="gold"
          className="mt-4 w-full"
          loading={state.pending.tiers}
          onClick={() => dispatch(SaveTiers(tiers))}
        >
          Save tiers
        </Button>
      )}
    </Panel>
  );
}
