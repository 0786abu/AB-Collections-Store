import Link from "next/link";
import {
  LuArrowUpRight,
  LuGift,
  LuLink,
  LuLayers,
} from "react-icons/lu";
import type { AdminProduct, AdminState } from "../../lib/types";
import { bundleTotal, money } from "../../lib/utils";
import Panel, { panelTitle } from "../../ui/Panel";
import Button from "../../ui/Button";
import ProductThumb from "../../ui/ProductThumb";
import { Badge, StatusBadge } from "../../ui/Badge";
import EmptyState from "../../ui/EmptyState";
import { getProductRecommendations } from "./productDetailData";

export default function ProductDetailConnections({
  product: p,
  state,
}: {
  product: AdminProduct;
  state: AdminState;
}) {
  const pairing = state.partners.find(
    (pair) => pair.productId === p.id,
  );

  const partner = state.products.find(
    (item) => item.id === pairing?.partnerId,
  );

  const recommendations = getProductRecommendations(state, p.id);

  const packages = state.packages.filter(
    (pack) => pack.productIds.includes(p.id),
  );

  return (
    <div className="space-y-5">
      <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <Panel>
          <div className="mb-4 flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-[#f8f0df] text-[#ac8241]">
              <LuLink size={19} />
            </span>
            <div>
              <span className="text-[9px] uppercase tracking-[0.15em] text-[#ab956f]">
                Selected partner
              </span>
              <h3 className={panelTitle}>
                A thoughtful pairing.
              </h3>
            </div>
          </div>

          {partner ? (
            <>
              <Link
                href={`/admin/products/${partner.id}`}
                className="block rounded-[18px] border border-[#ebe2d2] bg-[#fbf8f2] p-4 hover:border-[#cfb47e]"
              >
                <ProductThumb
                  src={partner.images[0]}
                  name={partner.name}
                  className="h-40 w-full border-0"
                />

                <div className="mt-3 flex flex-wrap gap-2">
                  <StatusBadge status={partner.publication} />
                  <Badge
                    tone={pairing?.enabled ? "green" : "gray"}
                  >
                    {pairing?.enabled
                      ? "Pairing enabled"
                      : "Pairing paused"}
                  </Badge>
                </div>

                <b className="mt-3 block text-[13px] leading-6 text-[#515347]">
                  {partner.name}
                </b>
                <strong className="mt-1 block text-[14px] text-[#a67c37]">
                  {money(partner.price)}
                </strong>
              </Link>

              <p className="my-4 text-[10px] leading-5 text-[#9b9180]">
                The saved companion product for this item's
                pairing section.
              </p>
            </>
          ) : (
            <EmptyState
              title="No partner selected."
              text="Choose a companion accessory for this product."
            />
          )}

          <Button
            href={`/admin/partners?product=${encodeURIComponent(p.id)}`}
            small
            className="w-full"
          >
            Manage partner
            <LuArrowUpRight size={13} />
          </Button>
        </Panel>

        <Panel>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <LuLayers
                size={20}
                className="text-[#b08c50]"
              />
              <h3 className={panelTitle}>Related products</h3>
            </div>
            <Badge tone="gray">
              {recommendations.automatic
                ? "Category fallback"
                : "Curated selection"}
            </Badge>
          </div>

          {recommendations.items.length ? (
            <div className="grid min-w-0 gap-3 sm:grid-cols-2">
              {recommendations.items.map((item, i) => (
                <Link
                  key={item.id}
                  href={`/admin/products/${item.id}`}
                  className="min-w-0 rounded-[16px] border border-[#eee6d8] p-3 transition-colors hover:border-[#cdb17a]"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-[9px] text-[#ad9670]">
                      0{i + 1}
                    </span>
                    <LuArrowUpRight
                      size={13}
                      className="text-[#b08c50]"
                    />
                  </div>

                  <ProductThumb
                    src={item.images[0]}
                    name={item.name}
                    className="h-24 w-full"
                  />

                  <b className="mt-3 line-clamp-2 block text-[11px] leading-5">
                    {item.name}
                  </b>
                  <span className="mt-1 block text-[12px] text-[#a67c37]">
                    {money(item.price)}
                  </span>
                  <span className="mt-2 inline-flex">
                    <StatusBadge status={item.publication} />
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No related products."
              text="Curate recommendations for this product."
            />
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[10px] leading-5 text-[#9b9180]">
              Same-category fallback:{" "}
              {recommendations.fallback
                ? "enabled"
                : "disabled"}.
            </p>
            <Button
              href={`/admin/related-products?product=${encodeURIComponent(p.id)}`}
              small
            >
              Manage recommendations
              <LuArrowUpRight size={13} />
            </Button>
          </div>
        </Panel>
      </div>

      <Panel>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <LuGift
              size={20}
              className="text-[#b08c50]"
            />
            <h3 className={panelTitle}>
              Included in bundle packages
            </h3>
          </div>
          <Button href="/admin/bundles" small>
            Manage bundles
            <LuArrowUpRight size={13} />
          </Button>
        </div>

        {packages.length ? (
          <div className="grid min-w-0 gap-3 lg:grid-cols-2">
            {packages.map((pack) => {
              const items = pack.productIds.flatMap((id) => {
                const item = state.products.find(
                  (item) => item.id === id,
                );
                return item ? [item] : [];
              });

              const pricing = bundleTotal(items, state.tiers);

              return (
                <Link
                  key={pack.id}
                  href="/admin/bundles"
                  className="flex min-w-0 flex-wrap items-center gap-3 rounded-[17px] border border-[#eee4d2] bg-[#fcf9f3] p-4"
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-white bg-[#f7edd9] text-[#b18a45]">
                    <LuGift size={21} />
                  </span>

                  <div className="min-w-0 flex-1">
                    <b className="block break-words text-[12px]">
                      {pack.name}
                    </b>
                    <span className="mt-1 block text-[10px] text-[#a19073]">
                      {items.length} products · {pricing.percent}%
                      bundle saving
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[12px] font-semibold text-[#a4772e]">
                      {money(pricing.total)}
                    </span>
                    <StatusBadge
                      status={pack.published ? "Published" : "Draft"}
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <EmptyState
            title="No bundle package includes this product."
            text={
              p.bundleEligible
                ? "Add it to a curated package from Bundles."
                : "Enable bundle eligibility from the product editor first."
            }
          />
        )}

        <p className="mt-4 text-[10px] leading-5 text-[#a09583]">
          Bundle prices use the current catalog and savings
          tiers. Coupons do not stack on bundle discounts.
        </p>
      </Panel>
    </div>
  );
}