import toast from 'react-hot-toast';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/static-request';
import type { AdminThunk } from '../store';
import type { AdminOrder } from '@/components/admin/lib/types';
import type { OrderStatus } from '@/types';
import {
  setAdminOrders,
  replaceAdminOrder,
  setAdminPending,
  setAdminError,
} from '../slices/adminSlice';
export const GetAdminOrders = (): AdminThunk => async (dispatch) => {
  dispatch(setAdminPending({ key: 'orders', value: true }));
  try {
    const { data } = await api.get<{ orders: AdminOrder[]; pages: number }>('/admin/orders');
    const orders = [...data.orders];
    for (let page = 2; page <= data.pages; page++) {
      const next = await api.get<{ orders: AdminOrder[] }>('/admin/orders', { params: { page } });
      orders.push(...next.data.orders);
    }
    dispatch(setAdminOrders(orders));
    return true;
  } catch (error) {
    dispatch(setAdminError(errorMessage(error)));
    return false;
  } finally {
    dispatch(setAdminPending({ key: 'orders', value: false }));
  }
};
export const GetAdminOrder =
  (id: string): AdminThunk =>
  async (dispatch) => {
    try {
      const { data } = await api.get<{ order: AdminOrder }>(
        '/admin/orders/' + encodeURIComponent(id),
      );
      dispatch(replaceAdminOrder(data.order));
      return true;
    } catch (error) {
      dispatch(setAdminError(errorMessage(error)));
      return false;
    }
  };
export const UpdateOrderStatus =
  (id: string, status: OrderStatus): AdminThunk =>
  async (dispatch, getState) => {
    const order = getState().admin.orders.find((o) => o.id === id);
    if (!order) return false;
    const key = 'order-' + id;
    dispatch(setAdminPending({ key, value: true }));
    try {
      const { data } = await api.patch<{ order: AdminOrder }>(
        '/admin/orders/' + encodeURIComponent(id),
        { version: order.version, status },
      );
      dispatch(replaceAdminOrder(data.order));
      toast.success('Order status updated.');
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
      return false;
    } finally {
      dispatch(setAdminPending({ key, value: false }));
    }
  };
export const SaveOrderDetails =
  (id: string, changes: { courier: string; tracking: string; note: string }): AdminThunk =>
  async (dispatch, getState) => {
    const order = getState().admin.orders.find((o) => o.id === id);
    if (!order) return false;
    const key = 'details-' + id;
    dispatch(setAdminPending({ key, value: true }));
    try {
      const { data } = await api.patch<{ order: AdminOrder }>(
        '/admin/orders/' + encodeURIComponent(id),
        { version: order.version, ...changes },
      );
      dispatch(replaceAdminOrder(data.order));
      toast.success('Order details saved.');
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
      return false;
    } finally {
      dispatch(setAdminPending({ key, value: false }));
    }
  };
