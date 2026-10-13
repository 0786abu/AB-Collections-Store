"use client";

import { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  LuArrowLeft,
  LuArrowUpRight,
  LuPencil,
  LuLink,
} from "react-icons/lu";
import { useAdminSelector } from "@/redux/admin/hooks";
import PageHeader from "../../ui/PageHeader";
import Button from "../../ui/Button";
import Panel from "../../ui/Panel";
import Tabs from "../../ui/Tabs";
import EmptyState from "../../ui/EmptyState";
import Modal from "../../ui/Modal";
import StockAdjustmentForm from "../../inventory/StockAdjustmentForm";
import ProductDetailGallery from "./ProductDetailGallery";
import ProductDetailSummary from "./ProductDetailSummary";
import ProductDetailMetrics from "./ProductDetailMetrices";
import ProductDetailOverview from "./ProductDetailOverview";
import ProductDetailConnections from "./ProductDetailConnections";
import ProductDetailOrders from "./ProductDetailOrders";
import ProductDetailReviews from "./ProductDetailReviews";
import { getProductActivity } from "./productDetailData";

const tabs = [
  "Overview",
  "Product links",
  "Orders",
  "Reviews",
] as const;

export default function ProductDetailPage({
  id,
}: {
  id: string;
}) {
  const state = useAdminSelector((s) => s.admin);
  const [tab, setTab] = useState<(typeof tabs)[number]>("Overview");
  const [adjust, setAdjust] = useState(false);

  const product = state.products.find((item) => item.id === id);

  async function copyLink() {
    try {
      const url = new URL(
        `/admin/products/${id}`,
        window.location.origin,
      ).href;

      await navigator.clipboard.writeText(url);
      toast.success("Admin product link copied.");
    } catch {
      toast.error(
        "Clipboard unavailable. Copy this page's address from the browser.",
      );
    }
  }

  if (!product) {
    return (
      <>
        <PageHeader
          title="Product not found."
          section="Products"
          actions={
            <Button href="/admin/products">
              Back to products
            </Button>
          }
        />
        <EmptyState
          title="This product isn't in your collection."
          text="Return to the product list to select an available item."
        />
      </>
    );
  }

  const activity = getProductActivity(state, id);

  return (
    <>
      <PageHeader
        title="Your product, at a glance."
        subtitle="One clear view of every detail, connection and customer experience."
        section="Products / Product details"
        actions={
          <>
            <Button
              href="/admin/products"
              small
              variant="quiet"
            >
              <LuArrowLeft size={14} />
              Products
            </Button>

            <Button small onClick={copyLink}>
              <LuLink size={14} />
              Copy link
            </Button>

            <Button
              href={`/admin/products/${id}/edit`}
              variant="gold"
              small
            >
              <LuPencil size={14} />
              Edit product
            </Button>
          </>
        }
      />

      <Panel className="mb-5 p-3! sm:p-5! 2xl:p-6!">
        <div className="grid min-w-0 items-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] xl:gap-7">
          <ProductDetailGallery product={product} />
          <ProductDetailSummary product={product} />
        </div>
      </Panel>

      <ProductDetailMetrics
        product={product}
        state={state}
        activity={activity}
      />

      <div className="mb-5">
        <Tabs
          items={tabs}
          value={tab}
          onChange={setTab}
        />
      </div>

      <div
        role="region"
        aria-label={`${tab} for ${product.name}`}
      >
        {tab === "Overview" && (
          <ProductDetailOverview
            product={product}
            state={state}
            activity={activity}
            onAdjust={() => setAdjust(true)}
          />
        )}

        {tab === "Product links" && (
          <ProductDetailConnections
            product={product}
            state={state}
          />
        )}

        {tab === "Orders" && (
          <ProductDetailOrders
            orders={activity.orders}
            productId={id}
          />
        )}

        {tab === "Reviews" && (
          <ProductDetailReviews
            product={product}
            state={state}
            activity={activity}
          />
        )}
      </div>

      <div className="mt-5 flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-[18px] border border-[#eee3d0] bg-[#fcf9f3] px-4 py-3 text-[10px] text-[#a0927b]">
        <span>
          Admin catalog view · changes stay in this demo workspace.
        </span>
        <Link
          href={`/admin/products/${id}/edit`}
          className="inline-flex items-center gap-1 text-[#a67d37]"
        >
          Keep every detail up to date
          <LuArrowUpRight size={12} />
        </Link>
      </div>

      <Modal
        open={adjust}
        onClose={() => setAdjust(false)}
        title="Adjust this product's stock"
      >
        <StockAdjustmentForm
          key={id}
          productId={id}
        />
      </Modal>
    </>
  );
}