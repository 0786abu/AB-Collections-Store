import toast from 'react-hot-toast';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/static-request';
import type { AppThunk } from '../store';
import type { Address, Order } from '@/types';
import {
  setAddresses,
  setOrders,
  upsertOrder,
  setAccountLoading,
  setAccountError,
  setCheckoutLoading,
} from '../slices/accountSlice';
import { GetCart } from './cartActions';
export const GetAddresses = (): AppThunk<Promise<boolean>> => async (dispatch, getState) => {
  const owner = getState().auth.user?.email;
  try {
    const { data } = await api.get<{ addresses: Address[] }>('/addresses');
    if (getState().auth.user?.email !== owner) return false;
    dispatch(setAddresses(data.addresses));
    return true;
  } catch (error) {
    dispatch(setAccountError(errorMessage(error)));
    return false;
  }
};
export const SaveAddress =
  (address: Address): AppThunk<Promise<boolean>> =>
  async (dispatch, getState) => {
    const owner = getState().auth.user?.email;
    dispatch(setAccountLoading(true));
    try {
      const { data } = await api.post<{ addresses: Address[] }>('/addresses', address);
      if (getState().auth.user?.email !== owner) return false;
      dispatch(setAddresses(data.addresses));
      toast.success('Address saved.');
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
      return false;
    } finally {
      dispatch(setAccountLoading(false));
    }
  };
export const DeleteAddress =
  (id: string): AppThunk<Promise<boolean>> =>
  async (dispatch, getState) => {
    const owner = getState().auth.user?.email;
    dispatch(setAccountLoading(true));
    try {
      const { data } = await api.delete<{ addresses: Address[] }>('/addresses', { params: { id } });
      if (getState().auth.user?.email !== owner) return false;
      dispatch(setAddresses(data.addresses));
      toast.success('Address removed.');
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
      return false;
    } finally {
      dispatch(setAccountLoading(false));
    }
  };
export const MakeDefaultAddress =
  (id: string): AppThunk<Promise<boolean>> =>
  async (dispatch, getState) => {
    const address = getState().account.addresses.find((a) => a.id === id);
    if (!address) return false;
    return dispatch(SaveAddress({ ...address, isDefault: true }));
  };
export const GetOrders = (): AppThunk<Promise<boolean>> => async (dispatch, getState) => {
  const owner = getState().auth.user?.email;
  dispatch(setAccountLoading(true));
  dispatch(setAccountError(null));
  try {
    const { data } = await api.get<{ orders: Order[]; pages: number }>('/orders');
    const orders = [...data.orders];
    for (let page = 2; page <= data.pages; page++) {
      const response = await api.get<{ orders: Order[] }>('/orders', { params: { page } });
      orders.push(...response.data.orders);
    }
    if (getState().auth.user?.email !== owner) return false;
    dispatch(setOrders(orders));
    return true;
  } catch (error) {
    dispatch(setAccountError(errorMessage(error)));
    return false;
  } finally {
    dispatch(setAccountLoading(false));
  }
};
export const GetOrder =
  (id: string): AppThunk<Promise<boolean>> =>
  async (dispatch, getState) => {
    const owner = getState().auth.user?.email;
    dispatch(setAccountLoading(true));
    dispatch(setAccountError(null));
    try {
      const { data } = await api.get<{ order: Order }>('/orders/' + encodeURIComponent(id));
      if (getState().auth.user?.email !== owner) return false;
      dispatch(upsertOrder(data.order));
      await dispatch(GetCart());
      return true;
    } catch (error) {
      dispatch(setAccountError(errorMessage(error)));
      return false;
    } finally {
      dispatch(setAccountLoading(false));
    }
  };
export type CheckoutValues = {
  checkoutKey: string;
  cartVersion: number;
  expectedTotal: number;
  address: Address;
  saveAddress: boolean;
  shipping: 'standard' | 'express' | 'collection';
  payment: 'Cash on delivery' | 'Stripe';
  agreed: true;
};
export const SubmitCheckout =
  (values: CheckoutValues): AppThunk<Promise<{ order: Order; clientSecret?: string } | null>> =>
  async (dispatch, getState) => {
    if (getState().account.checkoutLoading) return null;
    const owner = getState().auth.user?.email;
    dispatch(setCheckoutLoading(true));
    dispatch(setAccountError(null));
    try {
      const { data } = await api.post<{ order: Order; clientSecret?: string }>('/orders', values, {
        timeout: 60000,
      });
      if (getState().auth.user?.email !== owner) return null;
      dispatch(upsertOrder(data.order));
      if (data.order.phase === 'confirmed') toast.success('Order placed.');
      return data;
    } catch (error) {
      const message = errorMessage(error);
      dispatch(setAccountError(message));
      toast.error(message);
      await dispatch(GetCart());
      return null;
    } finally {
      dispatch(setCheckoutLoading(false));
    }
  };
export const CancelOrder =
  (id: string): AppThunk<Promise<boolean>> =>
  async (dispatch, getState) => {
    const owner = getState().auth.user?.email;
    const order = getState().account.orders.find((o) => o.id === id);
    if (!order) return false;
    dispatch(setAccountLoading(true));
    try {
      const { data } = await api.post<{ order: Order }>(
        '/orders/' + encodeURIComponent(id) + '/cancel',
        { version: order.version },
      );
      if (getState().auth.user?.email !== owner) return false;
      dispatch(upsertOrder(data.order));
      await dispatch(GetCart());
      toast.success('Order cancelled.');
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
      return false;
    } finally {
      dispatch(setAccountLoading(false));
    }
  };

export const ResumeOrderPayment =
  (id: string): AppThunk<Promise<{ order: Order; clientSecret?: string } | null>> =>
  async (dispatch, getState) => {
    const owner = getState().auth.user?.email;
    dispatch(setAccountLoading(true));
    try {
      const { data } = await api.post<{ order: Order; clientSecret?: string }>(
        '/orders/' + encodeURIComponent(id) + '/payment',
      );
      if (getState().auth.user?.email !== owner) return null;
      dispatch(upsertOrder(data.order));
      return data;
    } catch (error) {
      toast.error(errorMessage(error));
      return null;
    } finally {
      dispatch(setAccountLoading(false));
    }
  };
