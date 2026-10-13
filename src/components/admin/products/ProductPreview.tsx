"use client";
import type { AdminProduct } from "../lib/types";
import { money, salePercent } from "../lib/utils";
import Panel, { panelTitle } from "../ui/Panel";
import ProductThumb from "../ui/ProductThumb";
import { Badge } from "../ui/Badge";
import { Field, Select, Toggle } from "../ui/Fields";
export default function ProductPreview({
  product: p,
  onChange,
}: {
  product: AdminProduct;
  onChange: (patch: Partial<AdminProduct>) => void;
}) {
  return (
    <Panel>
      <h2 className={`${panelTitle} mb-4`}>Product preview</h2>
      <ProductThumb
        src={p.images[0]}
        name={p.name}
        className="h-56 w-full rounded-[17px]"
      />
      <p className="mt-4 text-[10px] text-[#9a8e7d]">{p.brand || "Brand"}</p>
      <h3 className="mt-1 text-[20px]! font-bold! leading-7! tracking-tight!">
        {p.name || "Your next essential"}
      </h3>
      <div className="my-3 flex flex-wrap items-center gap-2">
        <b className="text-[22px] text-[#a37529]">{money(p.price)}</b>
        {salePercent(p) > 0 && (
          <>
            <span className="text-[11px] text-[#a29a8d] line-through">
              {money(p.originalPrice!)}
            </span>
            <Badge>{salePercent(p)}% OFF</Badge>
          </>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3 border-t border-[#eee6d9] pt-4">
        <Field
          label="Current price"
          type="number"
          min="0.01"
          step="0.01"
          value={p.price || ""}
          onChange={(e) => onChange({ price: Number(e.target.value) })}
        />
        <Field
          label="Original price"
          type="number"
          min="0"
          step="0.01"
          value={p.originalPrice ?? ""}
          onChange={(e) =>
            onChange({
              originalPrice:
                e.target.value === "" ? undefined : Number(e.target.value),
            })
          }
        />
        <Field
          label="Physical stock"
          type="number"
          min="0"
          step="1"
          value={p.stock}
          onChange={(e) => onChange({ stock: Number(e.target.value) })}
        />
        <Select
          label="Condition"
          value={p.condition}
          onChange={(e) =>
            onChange({ condition: e.target.value as AdminProduct["condition"] })
          }
        >
          <option>New</option>
          <option>Pre-owned</option>
        </Select>
      </div>
      <div className="mt-4 flex flex-col gap-1 border-t border-[#eee6d9] pt-3">
        <Toggle
          label="Published"
          checked={p.publication === "Published"}
          onChange={(value) =>
            onChange({ publication: value ? "Published" : "Draft" })
          }
        />
        <Toggle
          label="Bundle eligible"
          checked={p.bundleEligible}
          onChange={(bundleEligible) => onChange({ bundleEligible })}
        />
        <Toggle
          label="New arrival"
          checked={p.newArrival}
          onChange={(newArrival) => onChange({ newArrival })}
        />
        <Toggle
          label="Best seller"
          checked={p.bestSeller}
          onChange={(bestSeller) => onChange({ bestSeller })}
        />
        <Toggle
          label="Premium pick"
          checked={p.premium}
          onChange={(premium) => onChange({ premium })}
        />
      </div>
    </Panel>
  );
}
