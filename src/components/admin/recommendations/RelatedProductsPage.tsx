"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  LuPlus,
  LuCheck,
  LuX,
  LuChevronLeft,
  LuChevronRight,
  LuGripVertical,
} from "react-icons/lu";
import toast from "react-hot-toast";
import { useAdminDispatch, useAdminSelector } from "@/redux/admin/hooks";
import { SaveRelated } from "@/redux/admin/actions/adminActions";
import { money } from "../lib/utils";
import PageHeader from "../ui/PageHeader";
import Button from "../ui/Button";
import Panel, { panelTitle } from "../ui/Panel";
import { Field, Select, Toggle } from "../ui/Fields";
import ProductThumb from "../ui/ProductThumb";
import { Badge } from "../ui/Badge";
import EmptyState from "../ui/EmptyState";
export default function RelatedProductsPage() {
  const state = useAdminSelector((s) => s.admin);
  const dispatch = useAdminDispatch();
  const params = useSearchParams();
  const [mainId, setMainId] = useState(
    params.get("product") ?? state.products[0]?.id ?? "",
  );
  const [ids, setIds] = useState<string[]>([]);
  const [fallback, setFallback] = useState(true);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  useEffect(() => {
    const id = params.get("product");
    if (id && state.products.some((p) => p.id === id)) setMainId(id);
  }, [params, state.products]);
  useEffect(() => {
    const record = state.related.find((r) => r.productId === mainId);
    setIds(record?.productIds ?? []);
    setFallback(record?.fallback ?? true);
  }, [mainId, state.related]);
  const toggle = (id: string) => {
    if (ids.includes(id)) setIds(ids.filter((i) => i !== id));
    else if (ids.length < 4) setIds([...ids, id]);
    else toast.error("Remove a recommendation before adding another.");
  };
  const move = (i: number, target: number) => {
    if (target < 0 || target >= ids.length) return;
    const next = [...ids];
    [next[i], next[target]] = [next[target], next[i]];
    setIds(next);
  };
  const main = state.products.find((p) => p.id === mainId);
  const candidates = state.products.filter(
    (p) =>
      p.id !== mainId &&
      p.publication === "Published" &&
      (category === "All" || p.category === category) &&
      `${p.name} ${p.brand} ${p.sku}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return (
    <>
      <PageHeader
        title="Curate the next discovery."
        subtitle="Choose what appears in ‘You might also like’."
        section="Related products"
        actions={
          <Button
            variant="gold"
            loading={state.pending.related}
            onClick={() =>
              dispatch(
                SaveRelated({ productId: mainId, productIds: ids, fallback }),
              )
            }
          >
            Save recommendations
          </Button>
        }
      />
      <Panel className="mb-5">
        <div className="flex items-center gap-4">
          <ProductThumb
            src={main?.images[0]}
            name={main?.name}
            className="size-16"
          />
          <div className="min-w-0 flex-1">
            <Select
              label="Main product"
              value={mainId}
              onChange={(e) => setMainId(e.target.value)}
            >
              {state.products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </Panel>
      <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Panel>
          <h2 className={panelTitle}>
            Selected recommendations{" "}
            <span className="text-[#8b8478]">· {ids.length} of 4</span>
          </h2>
          <div className="mt-4 grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
            {ids.map((id, i) => {
              const p = state.products.find((p) => p.id === id);
              return (
                <div
                  key={id}
                  className="relative min-w-0 rounded-[17px] border border-[#e9dfcd] p-3"
                >
                  <div className="mb-3 flex justify-between">
                    <div className="flex items-center gap-2">
                      <LuGripVertical className="text-[#a49478]" size={15} />
                      <Badge>{String(i + 1).padStart(2, "0")}</Badge>
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${p?.name}`}
                      onClick={() => toggle(id)}
                    >
                      <LuX size={15} />
                    </button>
                  </div>
                  <ProductThumb
                    src={p?.images[0]}
                    name={p?.name}
                    className="h-32 w-full"
                  />
                  <b className="mt-3 line-clamp-2 block text-[12px] leading-5">
                    {p?.name}
                  </b>
                  <p className="mt-2 text-[12px] font-semibold">
                    {money(p?.price ?? 0)}
                  </p>
                  <div className="mt-3 flex justify-between">
                    <Button
                      small
                      disabled={i === 0}
                      onClick={() => move(i, i - 1)}
                      aria-label="Move recommendation earlier"
                    >
                      <LuChevronLeft size={12} />
                    </Button>
                    <Button
                      small
                      disabled={i === ids.length - 1}
                      onClick={() => move(i, i + 1)}
                      aria-label="Move recommendation later"
                    >
                      <LuChevronRight size={12} />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
          {!ids.length && (
            <EmptyState
              title="Choose up to four recommendations."
              text="Use the product finder to curate this collection."
            />
          )}
          <div className="mt-5 rounded-[15px] border border-[#e9e2d6] bg-[#fbf8f1] p-4">
            <Toggle
              label="Use same-category fallback"
              checked={fallback}
              onChange={setFallback}
            />
            <p className="mt-2 text-[10px] leading-5 text-[#94846b]">
              When manual recommendations are unavailable, show suitable
              products from the same category.
            </p>
          </div>
        </Panel>
        <Panel>
          <h2 className={panelTitle}>Find products</h2>
          <div className="my-4 space-y-2">
            <Field
              aria-label="Search related products"
              placeholder="Search products, brand or SKU..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <Select
              aria-label="Product category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="All">All categories</option>
              {state.categories.map((c) => (
                <option key={c.id}>{c.name}</option>
              ))}
            </Select>
          </div>
          <div className="max-h-[640px] space-y-2 overflow-y-auto pr-1">
            {candidates.map((p) => (
              <div
                key={p.id}
                className="flex items-center gap-2.5 rounded-[14px] border border-[#eee8de] p-2.5"
              >
                <ProductThumb
                  src={p.images[0]}
                  name={p.name}
                  className="size-11"
                />
                <div className="min-w-0 flex-1">
                  <b className="line-clamp-2 block text-[11px] leading-5">
                    {p.name}
                  </b>
                  <span className="text-[10px] text-[#9a8d79]">
                    {money(p.price)}
                  </span>
                </div>
                <Button
                  small
                  variant={ids.includes(p.id) ? "light" : "gold"}
                  className="size-8 min-h-8! px-0!"
                  onClick={() => toggle(p.id)}
                  aria-label={
                    ids.includes(p.id) ? `Remove ${p.name}` : `Add ${p.name}`
                  }
                >
                  {ids.includes(p.id) ? (
                    <LuCheck size={14} />
                  ) : (
                    <LuPlus size={14} />
                  )}
                </Button>
              </div>
            ))}
            {!candidates.length && <EmptyState />}
          </div>
        </Panel>
      </div>
    </>
  );
}
