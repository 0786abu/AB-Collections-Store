'use client';
import { GetCustomers } from '@/redux/admin/actions/customerActions';
import { GetCoupons } from '@/redux/admin/actions/couponActions';
import { GetAdminOrders } from '@/redux/admin/actions/orderActions';
import { GetCatalog } from '@/redux/admin/actions/catalogActions';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Provider } from 'react-redux';
import { LazyMotion, domAnimation, MotionConfig } from 'framer-motion';
import toast from 'react-hot-toast';
import { makeAdminStore, type AdminStore } from '@/redux/admin/store';
import { GetProducts } from '@/redux/admin/actions/productActions';
import {
  setCatalog,
  setAdminOrders,
  clearStockHistory,
  setAdminCustomers,
  setCustomerDetail,
  setCoupons,
  setAdminProducts,
  hydrateAdmin,
  setAdminReady,
} from '@/redux/admin/slices/adminSlice';
import { isAdminSnapshot } from '@/redux/admin/persistence';
import { AdminReduxContext } from '@/redux/admin/context';
const KEY = 'ab_collections_admin_v1';
export default function AdminProvider({ children }: { children: ReactNode }) {
  const storeRef = useRef<AdminStore | null>(null);
  const [ready, setReady] = useState(false);
  if (!storeRef.current) storeRef.current = makeAdminStore();
  useEffect(() => {
    const store = storeRef.current!;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let storageError = false;
    try {
      const cached = localStorage.getItem(KEY);
      if (cached) {
        const saved: unknown = JSON.parse(cached);
        if (isAdminSnapshot(saved)) store.dispatch(hydrateAdmin(saved.data));
      }
    } catch {
      /* A damaged demo snapshot is ignored; seed data remains available. */
    }
    store.dispatch(setAdminReady());
    store.dispatch(setAdminOrders([]));
    store.dispatch(clearStockHistory());
    store.dispatch(setAdminCustomers([]));
    store.dispatch(setCustomerDetail(null));
    store.dispatch(setCoupons([]));
    store.dispatch(setAdminProducts([]));
    store.dispatch(setCatalog({ categories: [], brands: [], attributes: [] }));
    void Promise.all([
      store.dispatch(GetProducts()),
      store.dispatch(GetCatalog()),
      store.dispatch(GetCoupons()),
      store.dispatch(GetAdminOrders()),
      store.dispatch(GetCustomers()),
    ]).finally(() => setReady(true));
    const persist = () => {
      try {
        const { pending: _pending, error: _error, ...data } = store.getState().admin;
        localStorage.setItem(
          KEY,
          JSON.stringify({
            version: 1,
            data: {
              ...data,
              products: [],
              partners: [],
              categories: [],
              brands: [],
              attributes: [],
              coupons: [],
              orders: [],
              adjustments: [],
              customers: [],
              customerDetail: null,
            },
          }),
        );
      } catch {
        if (!storageError) {
          toast('Changes are saved for this session. Browser storage is full.', { icon: 'ℹ️' });
          storageError = true;
        }
      }
    };
    const unsubscribe = store.subscribe(() => {
      clearTimeout(timer);
      timer = setTimeout(persist, 250);
    });
    return () => {
      unsubscribe();
      clearTimeout(timer);
      persist();
    };
  }, []);
  return (
    <Provider store={storeRef.current} context={AdminReduxContext}>
      <MotionConfig reducedMotion="user">
        <LazyMotion features={domAnimation} strict>
          {ready ? (
            children
          ) : (
            <div className="grid min-h-screen place-items-center bg-[#fffdfa] text-center">
              <div>
                <span className="block font-serif text-5xl text-[#a87a31]">AB</span>
                <p className="text-xs text-[#9c8b70]">Opening your admin workspace…</p>
              </div>
            </div>
          )}
        </LazyMotion>
      </MotionConfig>
    </Provider>
  );
}
