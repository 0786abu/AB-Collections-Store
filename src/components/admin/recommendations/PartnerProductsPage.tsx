"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { LuPlus, LuPencil } from "react-icons/lu";
import { useAdminDispatch, useAdminSelector } from "@/redux/admin/hooks";
import { SavePartner } from "@/redux/admin/actions/adminActions";
import { availableStock, bundleTotal, money } from "../lib/utils";
import PageHeader from "../ui/PageHeader";
import Button from "../ui/Button";
import Panel, { panelTitle } from "../ui/Panel";
import { Select, Toggle } from "../ui/Fields";
import ProductThumb from "../ui/ProductThumb";
import ProductPicker from "../ui/ProductPicker";
import { Badge } from "../ui/Badge";
import EmptyState from "../ui/EmptyState";
export default function PartnerProductsPage() {
  const state = useAdminSelector((s) => s.admin);
  const dispatch = useAdminDispatch();
  const query = useSearchParams();
  const initial = query.get("product") ?? state.products[0]?.id ?? "";
  const [mainId, setMainId] = useState(initial);
  const [partnerId, setPartnerId] = useState("");
  const [enabled, setEnabled] = useState(true);
  const [pick, setPick] = useState(false);
  useEffect(() => {
    const value = query.get("product");
    if (value && state.products.some((p) => p.id === value)) setMainId(value);
  }, [query, state.products]);
  useEffect(() => {
    const saved = state.partners.find((p) => p.productId === mainId);
    setPartnerId(saved?.partnerId ?? "");
    setEnabled(saved?.enabled ?? true);
  }, [mainId, state.partners]);
  const main = state.products.find((p) => p.id === mainId);
  const partner = state.products.find((p) => p.id === partnerId);
  const items = main && partner ? [main, partner] : [];
  const totals = bundleTotal(items, state.tiers);
  const valid =
    items.length === 2 &&
    items.every(
      (p) =>
        p.publication === "Published" &&
        p.bundleEligible &&
        availableStock(state, p) > 0,
    );
  return (
    <>
      <PageHeader
        title="Better, together."
        subtitle="Choose the perfect partner for each essential."
        section="Partner products"
        actions={
          <Button
            variant="gold"
            disabled={enabled && !valid}
            loading={state.pending.partner}
            onClick={() =>
              dispatch(SavePartner({ productId: mainId, partnerId, enabled }))
            }
          >
            Save pairing
          </Button>
        }
      />
      <Panel>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className={panelTitle}>Complete your setup</h2>
          <Toggle label="Enabled" checked={enabled} onChange={setEnabled} />
        </div>
        <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,.7fr)]">
          <div className="rounded-[18px] border border-[#ede7dc] p-4">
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
            {main && (
              <>
                <ProductThumb
                  src={main.images[0]}
                  name={main.name}
                  className="my-4 h-36 w-full"
                />
                <b className="block text-[13px]">{main.name}</b>
                <strong className="my-2 block text-[21px]">
                  {money(main.price)}
                </strong>
                <div className="flex flex-wrap gap-1">
                  <Badge
                    tone={main.publication === "Published" ? "green" : "gray"}
                  >
                    {main.publication}
                  </Badge>
                  <Badge
                    tone={availableStock(state, main) > 0 ? "green" : "rose"}
                  >
                    {availableStock(state, main)} available
                  </Badge>
                </div>
              </>
            )}
          </div>
          <div className="rounded-[18px] border border-[#cfac70] bg-[#fffefa] p-4">
            <div className="flex items-center justify-between gap-2">
              <b className="text-[13px]">Partner product</b>
              <Button small onClick={() => setPick(true)}>
                <LuPlus size={13} />
                Choose
              </Button>
            </div>
            {partner ? (
              <>
                <ProductThumb
                  src={partner.images[0]}
                  name={partner.name}
                  className="my-4 h-36 w-full"
                />
                <b className="block text-[13px]">{partner.name}</b>
                <strong className="my-2 block text-[21px]">
                  {money(partner.price)}
                </strong>
                <Badge>Bundle eligible</Badge>
              </>
            ) : (
              <EmptyState
                title="Choose a complementary product."
                text="Select a compatible accessory for this setup."
              />
            )}
          </div>
          <div className="rounded-[18px] border border-[#eee4d3] bg-[#faf6ed] p-5">
            <h3 className="text-[16px]! font-bold!">Pair preview</h3>
            <div className="mt-6 space-y-4 text-[11px]">
              <div className="flex justify-between gap-3">
                <span>Products ({items.length} items)</span>
                <b>{money(totals.subtotal)}</b>
              </div>
              <div className="flex justify-between gap-3">
                <span>Saving ({totals.percent}%)</span>
                <b className="text-[#358047]">−{money(totals.savings)}</b>
              </div>
            </div>
            <div className="mt-5 border-t border-[#e8dcc8] pt-5">
              <b className="text-[13px]">Bundle total</b>
              <strong className="mt-2 block text-[28px] text-[#a27935]">
                {money(totals.total)}
              </strong>
            </div>
            <p className="mt-5 rounded-xl bg-[#f4ebd9] p-3 text-[10px] leading-5 text-[#95784b]">
              Uses your bundle savings tiers. Check device and connector
              compatibility before saving.
            </p>
          </div>
        </div>
        {enabled && !valid && (
          <p className="mt-4 text-[11px] text-[#a0783e]">
            Select two published, eligible and in-stock products to enable this
            pair.
          </p>
        )}
      </Panel>
      <Panel className="mt-5">
        <h2 className={panelTitle}>Saved pairings</h2>
        <div className="mt-4 space-y-3">
          {state.partners.map((pair) => {
            const p = state.products.find((p) => p.id === pair.productId);
            const partner = state.products.find((p) => p.id === pair.partnerId);
            return (
              <div
                key={pair.productId}
                className="flex flex-wrap items-center gap-3 rounded-[15px] border border-[#ede6d9] p-3"
              >
                <ProductThumb src={p?.images[0]} />
                <span className="min-w-0 flex-1 text-[11px]">{p?.name}</span>
                <LuPlus size={14} className="text-[#a78651]" />
                <ProductThumb src={partner?.images[0]} />
                <span className="min-w-0 flex-1 text-[11px]">
                  {partner?.name || "No partner"}
                </span>
                <Toggle
                  label={pair.enabled ? "Enabled" : "Disabled"}
                  checked={pair.enabled}
                  disabled={state.pending.partner}
                  onChange={(enabled) =>
                    dispatch(SavePartner({ ...pair, enabled }))
                  }
                />
                <Button
                  small
                  onClick={() => setMainId(pair.productId)}
                  aria-label="Edit pairing"
                >
                  <LuPencil size={13} />
                </Button>
              </div>
            );
          })}
          {!state.partners.length && <EmptyState />}
        </div>
      </Panel>
      <ProductPicker
        open={pick}
        onClose={() => setPick(false)}
        onSelect={setPartnerId}
        selected={[partnerId]}
        excluded={[mainId]}
        bundle
        title="Choose a partner product"
      />
    </>
  );
}
