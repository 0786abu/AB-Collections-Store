"use client";
import { useState } from "react";
import { LuCheck, LuPlus, LuSearch } from "react-icons/lu";
import { useAdminSelector } from "@/redux/admin/hooks";
import { availableStock, money } from "../lib/utils";
import Modal from "./Modal";
import ProductThumb from "./ProductThumb";
import { Field } from "./Fields";
import { Badge } from "./Badge";
import EmptyState from "./EmptyState";
import Button from "./Button";
export default function ProductPicker({
  open,
  onClose,
  onSelect,
  selected = [],
  excluded = [],
  bundle = false,
  title = "Choose a product",
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (id: string) => void;
  selected?: string[];
  excluded?: string[];
  bundle?: boolean;
  title?: string;
}) {
  const state = useAdminSelector((s) => s.admin);
  const [query, setQuery] = useState("");
  const rows = state.products.filter(
    (p) =>
      !excluded.includes(p.id) &&
      p.publication === "Published" &&
      (!bundle || (p.bundleEligible && availableStock(state, p) > 0)) &&
      `${p.name} ${p.brand} ${p.sku}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="relative mb-4">
        <LuSearch
          className="absolute left-3 top-3.5 text-[#96866e]"
          size={16}
        />
        <Field
          aria-label="Search products"
          placeholder="Search name, brand or SKU..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-9"
        />
      </div>
      <div className="max-h-[55dvh] space-y-2 overflow-y-auto">
        {rows.length ? (
          rows.map((p) => (
            <div
              key={p.id}
              className="flex min-w-0 items-center gap-3 rounded-[15px] border border-[#ede6db] p-3"
            >
              <ProductThumb src={p.images[0]} name={p.name} />
              <div className="min-w-0 flex-1">
                <b className="block text-[12px] leading-5">{p.name}</b>
                <p className="mt-1 text-[10px] text-[#8a8377]">
                  {p.brand} · {money(p.price)}
                </p>
              </div>
              <Button
                small
                variant={selected.includes(p.id) ? "light" : "gold"}
                onClick={() => {
                  onSelect(p.id);
                  onClose();
                }}
                aria-label={`Select ${p.name}`}
              >
                {selected.includes(p.id) ? (
                  <LuCheck size={15} />
                ) : (
                  <LuPlus size={15} />
                )}
              </Button>
            </div>
          ))
        ) : (
          <EmptyState />
        )}
      </div>
      {bundle && (
        <div className="mt-4">
          <Badge>Published, eligible and in-stock products</Badge>
        </div>
      )}
    </Modal>
  );
}
