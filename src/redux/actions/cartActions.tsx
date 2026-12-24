import toast from 'react-hot-toast';
import { api } from '@/lib/api';
import axios from 'axios';
import type { AppThunk } from '../store';
import { receiveCart, setCartPending, setCartError, clearCart } from '../slices/cartSlice';
import { errorMessage } from '@/lib/static-request';
export const GetCart = (): AppThunk<Promise<boolean>> => async (dispatch, getState) => {
  const owner = getState().auth.user?.email;
  dispatch(setCartPending({ key: 'read', value: true }));
  try {
    const { data } = await api.get('/cart');
    if (getState().auth.user?.email !== owner) return false;
    dispatch(receiveCart(data));
    return true;
  } catch (error) {
    if (getState().auth.user?.email !== owner) return false;
    if (axios.isAxiosError(error) && error.response?.status === 401) dispatch(clearCart());
    else dispatch(setCartError(errorMessage(error)));
    return false;
  } finally {
    dispatch(setCartPending({ key: 'read', value: false }));
  }
};
export const AddToCart =
  (productId: string, quantity = 1): AppThunk<Promise<boolean>> =>
  async (dispatch, getState) => {
    const owner = getState().auth.user?.email;
    const key = 'add:' + productId;
    if (getState().cart.pending[key]) return false;
    dispatch(setCartPending({ key, value: true }));
    dispatch(setCartError(null));
    try {
      const { data } = await api.post('/cart', {
        operation: 'add',
        kind: 'product',
        productIds: [productId],
        quantity,
      });
      if (getState().auth.user?.email !== owner) return false;
      dispatch(receiveCart(data));
      toast.success('Added to your bag');
      return true;
    } catch (error) {
      if (getState().auth.user?.email !== owner) return false;
      dispatch(setCartError(errorMessage(error)));
      toast.error(errorMessage(error));
      await dispatch(GetCart());
      return false;
    } finally {
      dispatch(setCartPending({ key, value: false }));
    }
  };
export const UpdateCartQuantity =
  (id: string, quantity: number): AppThunk<Promise<boolean>> =>
  async (dispatch, getState) => {
    const owner = getState().auth.user?.email;
    const key = 'quantity:' + id;
    if (getState().cart.pending[key]) return false;
    dispatch(setCartPending({ key, value: true }));
    dispatch(setCartError(null));
    try {
      const { data } = await api.post('/cart', {
        operation: 'quantity',
        itemId: id,
        quantity,
        version: getState().cart.version,
      });
      if (getState().auth.user?.email !== owner) return false;
      dispatch(receiveCart(data));
      return true;
    } catch (error) {
      if (getState().auth.user?.email !== owner) return false;
      dispatch(setCartError(errorMessage(error)));
      toast.error(errorMessage(error));
      await dispatch(GetCart());
      return false;
    } finally {
      dispatch(setCartPending({ key, value: false }));
    }
  };
export const RemoveFromCart =
  (id: string): AppThunk<Promise<boolean>> =>
  async (dispatch, getState) => {
    const owner = getState().auth.user?.email;
    const key = 'remove:' + id;
    if (getState().cart.pending[key]) return false;
    dispatch(setCartPending({ key, value: true }));
    dispatch(setCartError(null));
    try {
      const { data } = await api.delete('/cart', {
        params: { itemId: id, version: getState().cart.version },
      });
      if (getState().auth.user?.email !== owner) return false;
      dispatch(receiveCart(data));
      return true;
    } catch (error) {
      if (getState().auth.user?.email !== owner) return false;
      dispatch(setCartError(errorMessage(error)));
      toast.error(errorMessage(error));
      await dispatch(GetCart());
      return false;
    } finally {
      dispatch(setCartPending({ key, value: false }));
    }
  };
export const ApplyCoupon =
  (code: string): AppThunk<Promise<boolean>> =>
  async (dispatch, getState) => {
    const owner = getState().auth.user?.email;
    const key = 'coupon';
    if (getState().cart.pending[key]) return false;
    dispatch(setCartPending({ key, value: true }));
    dispatch(setCartError(null));
    try {
      const { data } = await api.post('/cart', {
        operation: 'coupon',
        code,
        version: getState().cart.version,
      });
      if (getState().auth.user?.email !== owner) return false;
      dispatch(receiveCart(data));
      return true;
    } catch (error) {
      if (getState().auth.user?.email !== owner) return false;
      dispatch(setCartError(errorMessage(error)));
      toast.error(errorMessage(error));
      await dispatch(GetCart());
      return false;
    } finally {
      dispatch(setCartPending({ key, value: false }));
    }
  };
export const RemoveCoupon = (): AppThunk<Promise<boolean>> => async (dispatch, getState) => {
  const owner = getState().auth.user?.email;
  const key = 'coupon';
  if (getState().cart.pending[key]) return false;
  dispatch(setCartPending({ key, value: true }));
  dispatch(setCartError(null));
  try {
    const { data } = await api.post('/cart', {
      operation: 'coupon',
      code: null,
      version: getState().cart.version,
    });
    if (getState().auth.user?.email !== owner) return false;
    dispatch(receiveCart(data));
    return true;
  } catch (error) {
    if (getState().auth.user?.email !== owner) return false;
    dispatch(setCartError(errorMessage(error)));
    toast.error(errorMessage(error));
    await dispatch(GetCart());
    return false;
  } finally {
    dispatch(setCartPending({ key, value: false }));
  }
};
export const ClearCart = (): AppThunk<Promise<boolean>> => async (dispatch, getState) => {
  const owner = getState().auth.user?.email;
  const key = 'clear';
  if (getState().cart.pending[key]) return false;
  dispatch(setCartPending({ key, value: true }));
  dispatch(setCartError(null));
  try {
    const { data } = await api.delete('/cart', { params: { version: getState().cart.version } });
    if (getState().auth.user?.email !== owner) return false;
    dispatch(receiveCart(data));
    return true;
  } catch (error) {
    if (getState().auth.user?.email !== owner) return false;
    dispatch(setCartError(errorMessage(error)));
    toast.error(errorMessage(error));
    await dispatch(GetCart());
    return false;
  } finally {
    dispatch(setCartPending({ key, value: false }));
  }
};
export const SaveCartBundle =
  (productIds: string[], quantity = 1, itemId?: string): AppThunk<Promise<boolean>> =>
  async (dispatch, getState) => {
    const owner = getState().auth.user?.email;
    const key = 'bundle';
    if (getState().cart.pending[key]) return false;
    dispatch(setCartPending({ key, value: true }));
    dispatch(setCartError(null));
    try {
      const { data } = await api.post(
        '/cart',
        itemId
          ? { operation: 'bundle', itemId, productIds, version: getState().cart.version }
          : { operation: 'add', kind: 'bundle', productIds, quantity },
      );
      if (getState().auth.user?.email !== owner) return false;
      dispatch(receiveCart(data));
      return true;
    } catch (error) {
      if (getState().auth.user?.email !== owner) return false;
      dispatch(setCartError(errorMessage(error)));
      toast.error(errorMessage(error));
      await dispatch(GetCart());
      return false;
    } finally {
      dispatch(setCartPending({ key, value: false }));
    }
  };
