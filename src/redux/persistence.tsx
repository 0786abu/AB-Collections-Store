import type { AppStore } from './store';
import { sampleUser, sampleAddresses, sampleOrders } from '@/data/account';
import { products } from '@/data/products';
import { findCoupon, validateBundle } from '@/lib/pricing';
import { setCart, setCoupon } from './slices/cartSlice';
import { setBundleSelection, setEditingBundle } from './slices/bundleSlice';
import { setUser, setSampleUser } from './slices/authSlice';
import {
  setAddresses,
  setOrders,
  setWishlist,
  setReviews,
  setNotifications,
} from './slices/accountSlice';
import { setHydrated } from './slices/uiSlice';
import type { CartLine } from '@/types';
export const STORAGE_KEY = 'ab_collections_store_v1';
function validLine(value: unknown): value is CartLine {
  if (!value || typeof value !== 'object') return false;
  const l = value as CartLine;
  if (
    typeof l.id !== 'string' ||
    !Number.isInteger(l.quantity) ||
    l.quantity < 1 ||
    l.quantity > 99
  )
    return false;
  if (l.kind === 'product')
    return products.some((p) => p.id === l.productId && l.quantity <= p.stock);
  if (l.kind === 'bundle' && Array.isArray(l.productIds))
    try {
      validateBundle(l.productIds, products);
      return typeof l.name === 'string';
    } catch {
      return false;
    }
  return false;
}
export function hydrateStore(store: AppStore) {
  store.dispatch(setSampleUser(sampleUser));
  store.dispatch(setAddresses(sampleAddresses));
  store.dispatch(setOrders(sampleOrders));
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved.version === 1) {
        if (Array.isArray(saved.cart)) store.dispatch(setCart(saved.cart.filter(validLine)));
        store.dispatch(
          setCoupon(typeof saved.coupon === 'string' ? findCoupon(saved.coupon) : null),
        );
        if (Array.isArray(saved.bundle))
          store.dispatch(
            setBundleSelection(
              saved.bundle.filter(
                (id: unknown) => typeof id === 'string' && products.some((p) => p.id === id),
              ),
            ),
          );
        if (
          typeof saved.editingId === 'string' &&
          store
            .getState()
            .cart.lines.some((line) => line.kind === 'bundle' && line.id === saved.editingId)
        )
          store.dispatch(setEditingBundle(saved.editingId));
        if (
          saved.user &&
          typeof saved.user.name === 'string' &&
          typeof saved.user.email === 'string'
        )
          store.dispatch(setUser(saved.user));
        if (saved.sampleuser && typeof saved.sampleuser.email === 'string')
          store.dispatch(setSampleUser(saved.sampleuser));
        if (Array.isArray(saved.addresses))
          store.dispatch(
            setAddresses(
              saved.addresses.filter(
                (a: Record<string, unknown>) =>
                  a && typeof a.id === 'string' && typeof a.street === 'string',
              ),
            ),
          );
        if (Array.isArray(saved.orders))
          store.dispatch(
            setOrders(
              saved.orders.filter(
                (o: Record<string, unknown>) =>
                  o &&
                  typeof o.id === 'string' &&
                  Array.isArray(o.lines) &&
                  Array.isArray(o.products),
              ),
            ),
          );
        if (Array.isArray(saved.wishlist))
          store.dispatch(
            setWishlist(
              saved.wishlist.filter(
                (id: unknown) => typeof id === 'string' && products.some((p) => p.id === id),
              ),
            ),
          );
        if (Array.isArray(saved.reviews))
          store.dispatch(
            setReviews(
              saved.reviews.filter(
                (r: Record<string, unknown>) =>
                  r && typeof r.id === 'string' && typeof r.rating === 'number',
              ),
            ),
          );
        if (saved.notifications)
          store.dispatch(
            setNotifications({
              orders: !!saved.notifications.orders,
              offers: !!saved.notifications.offers,
            }),
          );
      }
    }
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
  store.dispatch(setHydrated(true));
  return store.subscribe(() => {
    const s = store.getState();
    if (!s.ui.hydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          version: 1,
          cart: s.cart.lines,
          coupon: s.cart.coupon?.code ?? null,
          bundle: s.bundle.selectedIds,
          editingId: s.bundle.editingId,
          user: s.auth.user,
          sampleuser: s.auth.sampleuser,
          addresses: s.account.addresses,
          orders: s.account.orders,
          wishlist: s.account.wishlist,
          reviews: s.account.reviews,
          notifications: s.account.notifications,
        }),
      );
    } catch {
      /* Full storage must not break shopping interactions. */
    }
  });
}
