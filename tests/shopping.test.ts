import test from 'node:test';
import assert from 'node:assert/strict';
import { makeStore } from '../src/redux/store';
import { setProducts } from '../src/redux/slices/catalogSlice';
import { products } from '../src/data/products';
import { setCart, setLineQuantity, setCoupon } from '../src/redux/slices/cartSlice';
import {
  StartBundle,
  ToggleBundleItem,
  AddBundleToCart,
  EditBundle,
} from '../src/redux/actions/bundleActions';
import { ApplyCoupon, AddToCart } from '../src/redux/actions/cartActions';
import { PlaceOrder, SaveAddress, CancelOrder } from '../src/redux/actions/accountActions';
import { sampleAddresses } from '../src/data/account';
import { filterProducts, DEFAULT_FILTERS } from '../src/lib/catalog';
import { calculateCart, findCoupon } from '../src/lib/pricing';
import { hydrateStore, STORAGE_KEY } from '../src/redux/persistence';

test('adding, editing and changing bundle quantity keeps one grouped wrapper', async () => {
  const store = makeStore();
  store.dispatch(setProducts(products));
  store.dispatch(StartBundle(['p001', 'p002']));
  assert.equal(await store.dispatch(AddBundleToCart()), true);
  const first = store.getState().cart.lines[0];
  assert.equal(first.kind, 'bundle');
  assert.equal(store.getState().cart.lines.length, 1);
  store.dispatch(setLineQuantity({ id: first.id, quantity: 2 }));
  store.dispatch(EditBundle(first.id));
  store.dispatch(ToggleBundleItem('p003'));
  assert.equal(await store.dispatch(AddBundleToCart()), true);
  const edited = store.getState().cart.lines[0];
  assert.equal(edited.id, first.id);
  assert.equal(edited.quantity, 2);
  assert.equal(edited.kind === 'bundle' ? edited.productIds.length : 0, 3);
  assert.equal(store.getState().cart.lines.length, 1);
  assert.equal(calculateCart(store.getState().cart.lines, products).total, 7957.8);
});
test('the sixth bundle selection is blocked without changing the selection', () => {
  const store = makeStore();
  store.dispatch(StartBundle(['p001', 'p002', 'p003', 'p004', 'p005']));
  store.dispatch(ToggleBundleItem('p006'));
  assert.equal(store.getState().bundle.selectedIds.length, 5);
  assert.equal(store.getState().bundle.selectedIds.includes('p006'), false);
});
test('invalid coupons do not replace the valid applied coupon', async () => {
  const store = makeStore();
  await store.dispatch(AddToCart('p003', 2));
  assert.equal(await store.dispatch(ApplyCoupon('welcome10')), true);
  assert.equal(await store.dispatch(ApplyCoupon('INVALID')), false);
  assert.equal(store.getState().cart.coupon?.code, 'WELCOME10');
});
test('checkout snapshots grouped items, excludes coupons from bundles and clears the bag', async () => {
  const store = makeStore();
  store.dispatch(StartBundle(['p001', 'p002']));
  await store.dispatch(AddBundleToCart());
  await store.dispatch(AddToCart('p003'));
  store.dispatch(setCoupon(findCoupon('WELCOME10')));
  const id = await store.dispatch(PlaceOrder(sampleAddresses[0], 'Cash on delivery', 250, false));
  assert.ok(id);
  const order = store.getState().account.orders[0];
  assert.equal(order.lines[0].kind, 'bundle');
  assert.equal(order.bundleSavings, 171.1);
  assert.equal(order.couponSavings, 99.9);
  assert.equal(order.total, 4400);
  assert.equal(store.getState().cart.lines.length, 0);
  assert.equal(store.getState().cart.coupon, null);
  assert.equal(order.status, 'Order placed');
  assert.equal(order.milestones.filter((m) => m.date).length, 1);
  assert.equal(order.products.length, 3);
  store.dispatch(CancelOrder(order.id));
  assert.equal(store.getState().account.orders[0].status, 'Cancelled');
});
test('saving the first address automatically marks it as default', async () => {
  const store = makeStore();
  assert.equal(
    await store.dispatch(SaveAddress({ ...sampleAddresses[0], id: '', isDefault: false })),
    true,
  );
  assert.equal(store.getState().account.addresses[0].isDefault, true);
});
test('combined filters and sorting operate on the entire 50-product catalog', () => {
  const result = filterProducts(
    products,
    { ...DEFAULT_FILTERS, category: 'Cables', brand: 'Anker', maxPrice: 2000 },
    'price-asc',
  );
  assert.deepEqual(
    result.map((p) => p.id),
    ['p002', 'p009'],
  );
  assert.equal(filterProducts(products, DEFAULT_FILTERS, 'recommended').length, 50);
  assert.deepEqual(
    filterProducts(products, DEFAULT_FILTERS, 'recommended')
      .slice(0, 8)
      .map((p) => p.id),
    ['p001', 'p002', 'p003', 'p004', 'p005', 'p006', 'p007', 'p008'],
  );
});
test('reload restores bundle edit context; malformed local JSON does not break hydration', () => {
  let data = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => data.set(k, v),
      removeItem: (k: string) => data.delete(k),
    },
  });
  const store = makeStore();
  const unsubscribe = hydrateStore(store);
  store.dispatch(
    setCart([
      {
        id: 'edit-me',
        kind: 'bundle',
        productIds: ['p001', 'p002'],
        name: 'Saved bundle',
        quantity: 1,
      },
    ]),
  );
  store.dispatch(EditBundle('edit-me'));
  const restored = makeStore();
  const stop = hydrateStore(restored);
  assert.equal(restored.getState().bundle.editingId, 'edit-me');
  assert.deepEqual(restored.getState().bundle.selectedIds, ['p001', 'p002']);
  unsubscribe();
  stop();
  data = new Map([[STORAGE_KEY, 'invalid json']]);
  const bad = makeStore();
  const stopBad = hydrateStore(bad);
  assert.equal(bad.getState().ui.hydrated, true);
  assert.equal(bad.getState().cart.lines.length, 0);
  stopBad();
});
