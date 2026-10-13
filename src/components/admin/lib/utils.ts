import type { AdminOrder, AdminProduct, AdminState, BundleTier } from "./types";
export const cx = (...parts: (string | false | null | undefined)[]) =>
  parts.filter(Boolean).join(" ");

export const money = (value: number | string) =>
  `Rs. ${Number(value || 0).toLocaleString("en-PK", { maximumFractionDigits: 2 })}`;

export function formatCompactPrice(p: string): string {
  const price = Number(p);
  return "Rs." + " " + new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  })
    .format(price)
    .toLowerCase();
}
 // "1t"
export const date = (value: string, time = false) =>
  new Date(value).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Karachi",
    ...(time ? { hour: "2-digit", minute: "2-digit" } : {}),
  });

export const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const initials = (name: string) =>
  name.startsWith("AB ")
    ? "AB"
    : name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word[0])
        .join("")
        .toUpperCase();
export const isSale = (p: AdminProduct) =>
  (p.originalPrice ?? p.price) > p.price;

export const salePercent = (p: AdminProduct) =>
  isSale(p) ? Math.round((1 - p.price / p.originalPrice!) * 100) : 0;

export const itemCount = (o: AdminOrder) =>
  o.lines.reduce(
    (sum, line) =>
      sum +
      line.quantity * (line.kind === "bundle" ? line.productIds.length : 1),
    0,
  );
export const orderProductIds = (o: AdminOrder) =>
  o.lines.flatMap((line) =>
    line.kind === "bundle" ? line.productIds : [line.productId],
  );
export const orderQuantity = (o: AdminOrder, id: string) =>
  o.lines.reduce(
    (sum, line) =>
      sum +
      ((
        line.kind === "bundle"
          ? line.productIds.includes(id)
          : line.productId === id
      )
        ? line.quantity
        : 0),
    0,
  );
export const reservedStock = (orders: AdminOrder[], id: string) =>
  orders
    .filter((o) => !["Delivered", "Cancelled"].includes(o.status))
    .reduce((sum, o) => sum + orderQuantity(o, id), 0);
export const availableStock = (
  state: Pick<AdminState, "orders">,
  p: AdminProduct,
) => Math.max(0, p.stock - reservedStock(state.orders, p.id));
export const bundleTotal = (items: AdminProduct[], tiers: BundleTier[]) => {
  const subtotal =
    Math.round(items.reduce((sum, p) => sum + p.price, 0) * 100) / 100;
  const percent = tiers.find((t) => t.count === items.length)?.percent ?? 0;
  const savings = Math.round(subtotal * percent) / 100;
  return {
    subtotal,
    percent,
    savings,
    total: Math.round((subtotal - savings) * 100) / 100,
  };
};
export function validateSelection(ids: string[], state: AdminState, min = 2) {
  if (ids.length < min || ids.length > 5 || new Set(ids).size !== ids.length)
    throw new Error("Choose 2–5 different products.");
  ids.forEach((id) => {
    const p = state.products.find((p) => p.id === id);
    if (
      !p ||
      p.publication !== "Published" ||
      !p.bundleEligible ||
      availableStock(state, p) <= 0
    )
      throw new Error(
        "Every bundle product must be published, eligible and in stock.",
      );
  });
}
export const couponStatus = (coupon: AdminState["coupons"][number]) =>
  coupon.expiresAt && coupon.expiresAt < new Date().toISOString().slice(0, 10)
    ? "Expired"
    : coupon.active
      ? "Active"
      : "Paused";
export const exportCsv = (filename: string, rows: (string | number)[][]) => {
  const safe = (value: string | number) => {
    let text = String(value);
    if (/^[=+@-]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };
  const url = URL.createObjectURL(
    new Blob(
      ["\uFEFF" + rows.map((row) => row.map(safe).join(",")).join("\n")],
      { type: "text/csv;charset=utf-8" },
    ),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
export async function imageToWebp(file: File, max = 1000): Promise<string> {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type))
    throw new Error("Choose a JPG, PNG or WebP image.");
  if (file.size > 8 * 1024 * 1024)
    throw new Error("Choose an image smaller than 8 MB.");
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, max / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Image processing is unavailable.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/webp", 0.88);
  } finally {
    URL.revokeObjectURL(url);
  }
}
