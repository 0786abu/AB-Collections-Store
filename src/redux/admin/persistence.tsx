import type { AdminState } from "@/components/admin/lib/types";

/** Validate browser data before allowing it to initialize editors and tables. */
export function isAdminSnapshot(
  value: unknown,
): value is { version: 1; data: AdminState } {
  if (!value || typeof value !== "object") return false;
  const snapshot = value as { version?: number; data?: AdminState };
  const state = snapshot.data;
  if (snapshot.version !== 1 || !state || typeof state !== "object")
    return false;
  const arrays = [
    "products",
    "categories",
    "brands",
    "attributes",
    "partners",
    "related",
    "packages",
    "tiers",
    "coupons",
    "orders",
    "customers",
    "reviews",
    "adjustments",
    "delivery",
  ] as const;
  if (!arrays.every((key) => Array.isArray(state[key]))) return false;
  if (
    typeof state.profile?.name !== "string" ||
    typeof state.profile.email !== "string" ||
    typeof state.paymentMethods?.cod !== "boolean" ||
    typeof state.paymentMethods.bank !== "boolean"
  )
    return false;
  if (
    !state.products.every(
      (p) =>
        p &&
        typeof p.id === "string" &&
        typeof p.name === "string" &&
        typeof p.brand === "string" &&
        Array.isArray(p.images) &&
        p.images.length === 5 &&
        p.images.every((src) => typeof src === "string") &&
        Array.isArray(p.tags) &&
        p.specs &&
        typeof p.specs === "object" &&
        Number.isFinite(p.price) &&
        Number.isInteger(p.stock) &&
        p.stock >= 0 &&
        ["Published", "Draft", "Archived"].includes(p.publication),
    )
  )
    return false;
  if (
    !state.orders.every(
      (o) =>
        o &&
        typeof o.id === "string" &&
        Number.isFinite(o.total) &&
        o.address &&
        Array.isArray(o.products) &&
        Array.isArray(o.milestones) &&
        Array.isArray(o.lines) &&
        o.lines.every(
          (line) =>
            line &&
            Number.isInteger(line.quantity) &&
            line.quantity > 0 &&
            (line.kind === "bundle"
              ? Array.isArray(line.productIds) && !!o.bundleDetails?.[line.id]
              : line.kind === "product" && typeof line.productId === "string"),
        ),
    )
  )
    return false;
  if (
    !state.customers.every(
      (c) =>
        c &&
        typeof c.id === "string" &&
        typeof c.name === "string" &&
        Array.isArray(c.addresses),
    )
  )
    return false;
  if (
    !state.reviews.every(
      (r) =>
        r &&
        typeof r.id === "string" &&
        typeof r.title === "string" &&
        Number.isFinite(r.rating) &&
        r.rating >= 1 &&
        r.rating <= 5 &&
        ["Pending", "Published", "Rejected"].includes(r.status),
    )
  )
    return false;
  return (
    state.tiers.length === 4 &&
    state.tiers.every(
      (tier, i) => tier.count === i + 2 && Number.isFinite(tier.percent),
    )
  );
}
