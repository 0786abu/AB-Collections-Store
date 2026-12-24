import type { AppStore } from './store';
import { products } from '@/data/products';
import { validateBundle } from '@/lib/pricing';
import { setBundleSelection, setEditingBundle } from './slices/bundleSlice';
import { setUser } from './slices/authSlice';
import { readUserSummary } from '@/lib/auth-storage';
import { setNotifications } from './slices/accountSlice';
import { setHydrated } from './slices/uiSlice';
export const STORAGE_KEY = 'ab_collections_store_v1';
export function hydrateStore(store: AppStore) {
  store.dispatch(setUser(readUserSummary()));
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved.version === 1) {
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

          bundle: s.bundle.selectedIds,
          editingId: s.bundle.editingId,

          notifications: s.account.notifications,
        }),
      );
    } catch {
      /* Full storage must not break shopping interactions. */
    }
  });
}
