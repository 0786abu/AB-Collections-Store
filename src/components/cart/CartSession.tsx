'use client';
import { GetAddresses, GetOrders } from '@/redux/actions/orderActions';
import { setAddresses, setOrders } from '@/redux/slices/accountSlice';
import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { GetCart } from '@/redux/actions/cartActions';
import { GetWishlistIds } from '@/redux/actions/wishlistActions';
import { clearCart } from '@/redux/slices/cartSlice';
export default function CartSession() {
  const dispatch = useAppDispatch();
  const id = useAppSelector((state) => state.auth.user?.email);
  const authenticated = useAppSelector((state) => state.auth.authenticated);
  useEffect(() => {
    if (authenticated && id) void dispatch(GetWishlistIds());
  }, [authenticated, id, dispatch]);
  useEffect(() => {
    dispatch(clearCart());
    dispatch(setAddresses([]));
    dispatch(setOrders([]));
    if (id) {
      void dispatch(GetCart());
      void dispatch(GetAddresses());
      void dispatch(GetOrders());
    }
    const refresh = () => {
      if (id) void dispatch(GetCart());
    };
    window.addEventListener('focus', refresh);
    const timer = setInterval(refresh, 60000);
    return () => {
      window.removeEventListener('focus', refresh);
      clearInterval(timer);
    };
  }, [id, dispatch]);
  return null;
}
