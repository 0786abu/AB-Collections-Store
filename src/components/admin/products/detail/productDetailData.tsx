import type { AdminState } from '../../lib/types';
import { orderQuantity } from '../../lib/utils';

export function getProductActivity(state: AdminState, productId: string) {
  const orders = state.orders
    .filter((order) => orderQuantity(order, productId) > 0)
    .sort((a, b) => b.placedAt.localeCompare(a.placedAt));

  const deliveredUnits = orders
    .filter((order) => order.status === 'Delivered')
    .reduce((sum, order) => sum + orderQuantity(order, productId), 0);

  const adjustments = state.adjustments
    .filter((item) => item.productId === productId)
    .sort((a, b) => b.date.localeCompare(a.date));

  return {
    orders,
    deliveredUnits,
    adjustments,
  };
}

export function getProductRecommendations(state: AdminState, productId: string) {
  const product = state.products.find((item) => item.id === productId);
  const items = product
    ? state.products
        .filter(
          (item) =>
            item.id !== productId &&
            item.publication === 'Published' &&
            ((!!product.brand && item.brand === product.brand) ||
              (!!product.category && item.category === product.category)),
        )
        .slice(0, 4)
    : [];
  return { items };
}
