import type { AdminState } from "../../lib/types";
import { orderQuantity } from "../../lib/utils";

export function getProductActivity(
  state: AdminState,
  productId: string,
) {
  const orders = state.orders
    .filter((order) => orderQuantity(order, productId) > 0)
    .sort((a, b) => b.placedAt.localeCompare(a.placedAt));

  const reviews = state.reviews
    .filter((review) => review.productId === productId)
    .sort((a, b) => b.date.localeCompare(a.date));

  const published = reviews.filter(
    (review) => review.status === "Published",
  );

  const rating = published.length
    ? published.reduce((sum, review) => sum + review.rating, 0) /
      published.length
    : null;

  const deliveredUnits = orders
    .filter((order) => order.status === "Delivered")
    .reduce(
      (sum, order) => sum + orderQuantity(order, productId),
      0,
    );

  const adjustments = state.adjustments
    .filter((item) => item.productId === productId)
    .sort((a, b) => b.date.localeCompare(a.date));

  return {
    orders,
    reviews,
    published,
    rating,
    deliveredUnits,
    adjustments,
  };
}

export function getProductRecommendations(
  state: AdminState,
  productId: string,
) {
  const product = state.products.find(
    (item) => item.id === productId,
  );

  const selection = state.related.find(
    (item) => item.productId === productId,
  );

  const manual = [...new Set(selection?.productIds ?? [])]
    .filter((id) => id !== productId)
    .flatMap((id) => {
      const item = state.products.find((item) => item.id === id);
      return item ? [item] : [];
    });

  const fallback = selection?.fallback ?? true;

  const items =
    manual.length || !fallback || !product
      ? manual.slice(0, 4)
      : state.products
          .filter(
            (item) =>
              item.id !== productId &&
              item.category === product.category &&
              item.publication === "Published",
          )
          .slice(0, 4);

  return {
    items,
    fallback,
    automatic: !manual.length && fallback,
  };
}