import toast from "react-hot-toast";
import type { UnknownAction } from "@reduxjs/toolkit";
import type { AdminThunk } from "../store";
import * as slice from "../slices/adminSlice";
import type {
  AdminState,
  AdminProduct,
  PartnerPair,
  RelatedSelection,
  CuratedPackage,
  AdminCoupon,
  StockAdjustment,
  AdminProfile,
  AdminCategory,
  AdminBrand,
  PaymentStatus,
} from "@/components/admin/lib/types";
import { ORDER_STEPS } from "@/components/admin/lib/types";
import {
  validateSelection,
  reservedStock,
  orderQuantity,
  slugify,
} from "@/components/admin/lib/utils";
import type { OrderStatus } from "@/types";

/** Replace this function with your Axios request. Actions own validation/loading/toasts. */
async function staticRequest<T>(value: T) {
  await new Promise((resolve) => setTimeout(resolve, 160));
  return value;
}
type Commit = (state: AdminState) => UnknownAction[];
const run =
  (key: string, message: string, commit: Commit): AdminThunk =>
  async (dispatch, getState) => {
    if (getState().admin.pending[key]) return false;
    dispatch(slice.setAdminPending({ key, value: true }));
    dispatch(slice.setAdminError(null));
    try {
      const changes = commit(getState().admin);
      await staticRequest(changes);
      changes.forEach((change) => dispatch(change));
      toast.success(message);
      return true;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Please try again.";
      dispatch(slice.setAdminError(message));
      toast.error(message);
      return false;
    } finally {
      dispatch(slice.setAdminPending({ key, value: false }));
    }
  };
export const SaveProduct = (product: AdminProduct): AdminThunk =>
  run("product", "Product saved", (state) => {
    if (!product.name.trim() || !product.brand.trim() || !product.category)
      throw new Error("Complete the product name, brand and category.");
    if (
      !Number.isFinite(product.price) ||
      product.price < 0 ||
      (product.publication === "Published" && product.price <= 0) ||
      !Number.isInteger(product.stock) ||
      product.stock < 0
    )
      throw new Error("Enter a valid price and whole-number stock quantity.");
    if (!Number.isInteger(product.lowStock) || product.lowStock < 0)
      throw new Error("Enter a valid low-stock threshold.");
    if (
      product.originalPrice != null &&
      (!Number.isFinite(product.originalPrice) ||
        product.originalPrice < product.price)
    )
      throw new Error("Original price must be at least the selling price.");
    if (
      product.publication === "Published" &&
      (product.images.length !== 5 || product.images.some((src) => !src))
    )
      throw new Error("Add all 5 product images before publishing.");
    if (product.stock < reservedStock(state.orders, product.id))
      throw new Error("Stock cannot be lower than the reserved quantity.");
    const slug = slugify(product.slug || product.name);
    const sku = product.sku.trim();
    if (
      !slug ||
      !sku ||
      state.products.some(
        (p) =>
          p.id !== product.id &&
          (p.slug === slug || p.sku.toLowerCase() === sku.toLowerCase()),
      )
    )
      throw new Error("Use a unique product slug and SKU.");
    return [
      slice.upsertAdminProduct({
        ...product,
        id: product.id || crypto.randomUUID(),
        name: product.name.trim(),
        slug,
        sku,
      }),
    ];
  });
export const PublishProducts = (
  ids: string[],
  publication: AdminProduct["publication"],
): AdminThunk =>
  run("publication", "Product visibility updated", (state) => {
    if (!ids.length) throw new Error("Select at least one product.");
    if (
      publication === "Published" &&
      state.products
        .filter((p) => ids.includes(p.id))
        .some((p) => p.images.some((src) => !src) || p.price <= 0)
    )
      throw new Error("Complete images and pricing before publishing.");
    return [slice.setProductPublication({ ids, publication })];
  });
export const SavePartner = (pair: PartnerPair): AdminThunk =>
  run("partner", "Pairing saved", (state) => {
    if (pair.enabled)
      validateSelection([pair.productId, pair.partnerId], state);
    else if (!state.products.some((p) => p.id === pair.productId))
      throw new Error("Select a main product.");
    return [slice.savePartner(pair)];
  });
export const SaveRelated = (selection: RelatedSelection): AdminThunk =>
  run("related", "Recommendations saved", (state) => {
    if (
      !state.products.some((p) => p.id === selection.productId) ||
      selection.productIds.length > 4 ||
      new Set(selection.productIds).size !== selection.productIds.length ||
      selection.productIds.includes(selection.productId)
    )
      throw new Error("Choose up to 4 different related products.");
    if (
      selection.productIds.some(
        (id) =>
          !state.products.some(
            (p) => p.id === id && p.publication === "Published",
          ),
      )
    )
      throw new Error("Choose published related products.");
    return [slice.saveRelated(selection)];
  });
export const SavePackage = (pack: CuratedPackage): AdminThunk =>
  run("package", "Package saved", (state) => {
    if (!pack.name.trim()) throw new Error("Enter a package name.");
    validateSelection(pack.productIds, state);
    return [
      slice.upsertPackage({ ...pack, id: pack.id || crypto.randomUUID() }),
    ];
  });
export const DeletePackage = (id: string): AdminThunk =>
  run("package", "Package removed", () => [slice.removePackage(id)]);
export const SaveTiers = (tiers: AdminState["tiers"]): AdminThunk =>
  run("tiers", "Savings tiers saved", () => {
    if (
      tiers.length !== 4 ||
      tiers.some(
        (tier, i) =>
          tier.count !== i + 2 ||
          !Number.isFinite(tier.percent) ||
          tier.percent < 0 ||
          tier.percent > 100 ||
          (i > 0 && tier.percent < tiers[i - 1].percent),
      )
    )
      throw new Error(
        "Use increasing savings percentages between 0 and 100 for 2–5 products.",
      );
    return [slice.setBundleTiers(tiers)];
  });
export const SaveCoupon = (coupon: AdminCoupon): AdminThunk =>
  run("coupon", "Coupon saved", (state) => {
    const code = coupon.code.trim().toUpperCase();
    if (
      !/^[A-Z0-9_-]{3,24}$/.test(code) ||
      state.coupons.some((c) => c.id !== coupon.id && c.code === code)
    )
      throw new Error("Use a unique coupon code of 3–24 letters or numbers.");
    if (
      !Number.isFinite(coupon.percent) ||
      coupon.percent <= 0 ||
      coupon.percent > 100 ||
      !Number.isFinite(coupon.minimumEligible) ||
      coupon.minimumEligible < 0
    )
      throw new Error("Enter a valid discount and minimum eligible amount.");
    if (
      !Number.isInteger(coupon.usageLimit) ||
      !Number.isInteger(coupon.perCustomer) ||
      coupon.usageLimit < Math.max(1, coupon.used) ||
      coupon.perCustomer < 1
    )
      throw new Error("Enter valid usage limits.");
    return [
      slice.upsertCoupon({
        ...coupon,
        code,
        id: coupon.id || crypto.randomUUID(),
      }),
    ];
  });
export const DeleteCoupon = (id: string): AdminThunk =>
  run("coupon", "Coupon removed", () => [slice.removeCoupon(id)]);
export const AdjustStock = (
  adjustment: Omit<StockAdjustment, "id" | "date" | "by">,
): AdminThunk =>
  run("stock", "Stock adjusted", (state) => {
    const p = state.products.find((p) => p.id === adjustment.productId);
    if (
      !p ||
      !Number.isInteger(adjustment.delta) ||
      !adjustment.delta ||
      !adjustment.reason
    )
      throw new Error("Select a product, quantity and reason.");
    if (p.stock + adjustment.delta < reservedStock(state.orders, p.id))
      throw new Error(
        "This adjustment would reduce stock below the reserved quantity.",
      );
    return [
      slice.addStockAdjustment({
        ...adjustment,
        id: crypto.randomUUID(),
        date: new Date().toISOString(),
        by: state.profile.name,
      }),
    ];
  });
export const UpdateOrderStatus = (
  id: string,
  status: OrderStatus,
): AdminThunk =>
  run(`order-${id}`, "Order status updated", (state) => {
    const o = state.orders.find((o) => o.id === id);
    if (!o) throw new Error("Order not found.");
    if (["Cancelled", "Delivered"].includes(o.status) || status === o.status)
      throw new Error("This order cannot move to that status.");
    if (
      status === "Cancelled" &&
      !["Order placed", "Confirmed"].includes(o.status)
    )
      throw new Error("Only unprocessed orders can be cancelled.");
    if (
      status !== "Cancelled" &&
      (ORDER_STEPS.indexOf(status) <= ORDER_STEPS.indexOf(o.status) ||
        !ORDER_STEPS.includes(status))
    )
      throw new Error("Choose a later order status.");
    const now = new Date().toISOString();
    const next = ORDER_STEPS.indexOf(status);
    const changes: ReturnType<
      typeof slice.replaceAdminOrder | typeof slice.decrementDeliveredStock
    >[] = [];
    if (status === "Delivered") {
      const quantities = Object.fromEntries(
        state.products.map((p) => [p.id, orderQuantity(o, p.id)]),
      );
      if (state.products.some((p) => p.stock < quantities[p.id]))
        throw new Error("Not enough physical stock to complete this order.");
      changes.push(slice.decrementDeliveredStock(quantities));
    }
    changes.push(
      slice.replaceAdminOrder({
        ...o,
        status,
        milestones: o.milestones.map((m, i) => ({
          ...m,
          date: m.date || (i <= next ? now : null),
        })),
      }),
    );
    return changes;
  });
export const SaveOrderDetails = (
  id: string,
  changes: { courier: string; tracking: string; note: string },
): AdminThunk =>
  run(`details-${id}`, "Order details saved", (state) => {
    const o = state.orders.find((o) => o.id === id);
    if (!o) throw new Error("Order not found.");
    return [slice.replaceAdminOrder({ ...o, ...changes })];
  });
export const SetPaymentStatus = (
  id: string,
  paymentStatus: PaymentStatus,
): AdminThunk =>
  run(`payment-${id}`, "Payment status updated", (state) => {
    const o = state.orders.find((o) => o.id === id);
    if (!o || o.status === "Cancelled")
      throw new Error("This payment cannot be updated.");
    return [slice.replaceAdminOrder({ ...o, paymentStatus })];
  });
export const SetCustomerActive = (id: string, active: boolean): AdminThunk =>
  run(`customer-${id}`, "Account status updated", () => [
    slice.setCustomerActive({ id, active }),
  ]);
export const ModerateReview = (
  id: string,
  status: AdminState["reviews"][number]["status"],
  reply?: string,
): AdminThunk =>
  run(`review-${id}`, "Review updated", (state) => {
    const review = state.reviews.find((r) => r.id === id);
    if (!review) throw new Error("Review not found.");
    if ((reply ?? "").length > 1000)
      throw new Error("Keep the reply under 1,000 characters.");
    return [
      slice.replaceAdminReview({
        ...review,
        status,
        reply: reply ?? review.reply,
      }),
    ];
  });
export const SaveDeliverySettings = (
  delivery: AdminState["delivery"],
  paymentMethods: AdminState["paymentMethods"],
): AdminThunk =>
  run("delivery", "Delivery and payment preferences saved", () => {
    if (
      !delivery.some((d) => d.enabled) ||
      (!paymentMethods.cod && !paymentMethods.bank) ||
      delivery.some((d) => !Number.isFinite(d.price) || d.price < 0)
    )
      throw new Error(
        "Enable a delivery and payment method with valid charges.",
      );
    return [slice.setDelivery({ delivery, paymentMethods })];
  });
export const SaveAdminProfile = (profile: AdminProfile): AdminThunk =>
  run("profile", "Profile saved", () => {
    if (!profile.name.trim() || !/^\S+@\S+\.\S+$/.test(profile.email))
      throw new Error("Enter your name and a valid email address.");
    return [slice.setAdminProfile(profile)];
  });
export const SaveCategory = (category: AdminCategory): AdminThunk =>
  run("category", "Category saved", (state) => {
    const slug = slugify(category.slug || category.name);
    if (
      !category.name.trim() ||
      !slug ||
      state.categories.some(
        (c) =>
          c.id !== category.id &&
          (c.slug === slug ||
            c.name.toLowerCase() === category.name.toLowerCase()),
      )
    )
      throw new Error("Use a unique category name and slug.");
    return [
      slice.upsertCategory({
        ...category,
        slug,
        id: category.id || crypto.randomUUID(),
      }),
    ];
  });
export const ReorderCategories = (categories: AdminCategory[]): AdminThunk =>
  run("category-order", "Category order saved", () => [
    slice.setCategories(categories),
  ]);
export const SaveBrand = (brand: AdminBrand): AdminThunk =>
  run("brand", "Brand saved", (state) => {
    if (
      !brand.name.trim() ||
      state.brands.some(
        (b) =>
          b.id !== brand.id &&
          b.name.toLowerCase() === brand.name.toLowerCase(),
      )
    )
      throw new Error("Use a unique brand name.");
    return [
      slice.upsertBrand({ ...brand, id: brand.id || crypto.randomUUID() }),
    ];
  });
export const SaveAttributes = (attributes: string[]): AdminThunk =>
  run("attributes", "Attributes saved", () => [
    slice.setAttributes(
      Array.from(new Set(attributes.map((a) => a.trim()).filter(Boolean))),
    ),
  ]);
