'use client';
import CartSession from '@/components/cart/CartSession';
import { useEffect, useRef } from 'react';
import { Provider } from 'react-redux';
import { Toaster } from 'react-hot-toast';
import { makeStore, type AppStore, type RootState } from '@/redux/store';
import { hydrateStore } from '@/redux/persistence';
import { products } from '@/data/products';
import { setProducts } from '@/redux/slices/catalogSlice';
import AuthSession from '@/components/auth/AuthSession';
export default function StoreProvider({ children }: { children: React.ReactNode }) {
  const storeRef = useRef<AppStore | null>(null);
  const serverState = useRef<RootState | undefined>(undefined);
  if (!storeRef.current) {
    storeRef.current = makeStore();
    storeRef.current.dispatch(setProducts(products));
    serverState.current = storeRef.current.getState();
  }
  useEffect(() => {
    const unsubscribe = hydrateStore(storeRef.current!);

    return unsubscribe;
  }, []);
  return (
    <Provider store={storeRef.current} serverState={serverState.current}>
      <AuthSession />
      <CartSession />
      {children}
      <Toaster
        position="bottom-right"
        toastOptions={{
          duration: 3500,
          style: {
            borderRadius: 18,
            background: '#fff',
            color: '#171a20',
            boxShadow: '0 8px 32px #41331b22',
            border: '1px solid #e5d4b8',
          },
          success: { iconTheme: { primary: '#b38b4d', secondary: '#fff' } },
        }}
      />
    </Provider>
  );
}
