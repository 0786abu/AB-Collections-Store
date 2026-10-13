"use client";
import { useState } from "react";
import { LuPlus, LuPencil, LuTrash2 } from "react-icons/lu";
import { useAdminDispatch, useAdminSelector } from "@/redux/admin/hooks";
import { DeletePackage, SaveProduct } from "@/redux/admin/actions/adminActions";
import type { CuratedPackage } from "../lib/types";
import { availableStock, bundleTotal, money } from "../lib/utils";
import PageHeader from "../ui/PageHeader";
import Panel from "../ui/Panel";
import Button from "../ui/Button";
import Tabs from "../ui/Tabs";
import ProductThumb from "../ui/ProductThumb";
import { Badge, StatusBadge } from "../ui/Badge";
import { Field, Toggle } from "../ui/Fields";
import Modal from "../ui/Modal";
import Pagination from "../ui/Pagination";
import BundleTiersEditor from "./BundleTiersEditor";
import PackageEditor from "./PackageEditor";
const tabs = [
  "Curated packages",
  "Eligible products",
  "Savings tiers",
] as const;
export default function BundlesPage() {
  const state = useAdminSelector((s) => s.admin);
  const dispatch = useAdminDispatch();
  const [tab, setTab] = useState<(typeof tabs)[number]>("Curated packages");
  const [edit, setEdit] = useState<CuratedPackage | null>(null);
  const [remove, setRemove] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const eligible = state.products.filter((p) =>
    p.name.toLowerCase().includes(query.toLowerCase()),
  );
  const size = 8;
  const current = Math.min(
    page,
    Math.max(1, Math.ceil(eligible.length / size)),
  );
  return (
    <>
      <PageHeader
        title="More essentials. Better savings."
        subtitle="Manage curated packages and bundle eligibility."
        section="Bundles"
        actions={
          <Button
            variant="gold"
            onClick={() =>
              setEdit({
                id: "",
                name: "",
                description: "",
                image: "/images/editorial/bundle.webp",
                productIds: [],
                published: false,
              })
            }
          >
            <LuPlus size={16} />
            Create package
          </Button>
        }
      />
      <div className="mb-5">
        <Tabs items={tabs} value={tab} onChange={setTab} />
      </div>
      {tab === "Curated packages" && (
        <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            {state.packages.map((pack) => {
              const items = state.products.filter((p) =>
                pack.productIds.includes(p.id),
              );
              const totals = bundleTotal(items, state.tiers);
              return (
                <Panel key={pack.id} className="relative p-3!">
                  <ProductThumb
                    src={pack.image}
                    name={pack.name}
                    className="h-44 w-full rounded-[15px]"
                    cover
                  />
                  <div className="absolute right-5 top-5">
                    <StatusBadge
                      status={pack.published ? "Published" : "Draft"}
                    />
                  </div>
                  <h2 className="mt-4 text-[18px]! font-bold! leading-6!">
                    {pack.name}
                  </h2>
                  <p className="mt-2 min-h-10 text-[11px] leading-5 text-[#8e8170]">
                    {pack.description}
                  </p>
                  <div className="my-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f8f4ec] p-3">
                    <Badge>{items.length} products</Badge>
                    <b className="text-[11px] text-[#9b702d]">
                      {totals.percent}% saving
                    </b>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {items.map((p) => (
                      <ProductThumb
                        key={p.id}
                        src={p.images[0]}
                        name={p.name}
                        className="size-11"
                      />
                    ))}
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-2">
                    <b className="text-[14px] text-[#9b702d]">
                      {money(totals.total)}
                    </b>
                    <div className="flex gap-1">
                      <Button small onClick={() => setEdit(pack)}>
                        <LuPencil size={13} />
                        Edit
                      </Button>
                      <Button
                        small
                        onClick={() => setRemove(pack.id)}
                        aria-label={`Remove ${pack.name}`}
                      >
                        <LuTrash2 size={13} />
                      </Button>
                    </div>
                  </div>
                </Panel>
              );
            })}
          </div>
          <BundleTiersEditor />
        </div>
      )}
      {tab === "Savings tiers" && (
        <div className="max-w-xl">
          <BundleTiersEditor editable />
        </div>
      )}
      {tab === "Eligible products" && (
        <Panel>
          <div className="mb-4 max-w-sm">
            <Field
              aria-label="Search bundle eligible products"
              placeholder="Search products..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="space-y-3">
            {eligible.slice((current - 1) * size, current * size).map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center gap-3 rounded-xl border border-[#eee5d7] p-3"
              >
                <ProductThumb src={p.images[0]} />
                <div className="min-w-0 flex-1">
                  <b className="block text-[12px]">{p.name}</b>
                  <span className="text-[10px] text-[#9d927f]">
                    {p.publication} · {availableStock(state, p)} available
                  </span>
                </div>
                <Toggle
                  label="Bundle eligible"
                  checked={p.bundleEligible}
                  disabled={state.pending.product}
                  onChange={(bundleEligible) =>
                    dispatch(SaveProduct({ ...p, bundleEligible }))
                  }
                />
              </div>
            ))}
          </div>
          <Pagination
            count={eligible.length}
            page={current}
            size={size}
            onChange={setPage}
          />
        </Panel>
      )}
      {edit && (
        <PackageEditor
          key={edit.id || "new"}
          pack={edit}
          onClose={() => setEdit(null)}
        />
      )}
      <Modal
        open={!!remove}
        onClose={() => setRemove("")}
        title="Remove curated package?"
      >
        <p className="mb-4 text-[12px] leading-6 text-[#96866e]">
          The package will be removed. Its individual products and past orders
          remain available.
        </p>
        <Button
          variant="gold"
          loading={state.pending.package}
          onClick={async () => {
            if (await dispatch(DeletePackage(remove))) setRemove("");
          }}
        >
          Remove package
        </Button>
      </Modal>
    </>
  );
}
