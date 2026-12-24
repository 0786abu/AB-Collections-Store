import toast from 'react-hot-toast';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/static-request';
import type { AdminCustomer, AdminCustomerDetail } from '@/components/admin/lib/types';
import type { AdminThunk } from '../store';
import {
  setAdminCustomers,
  setCustomerDetail,
  replaceAdminCustomer,
  removeAdminCustomer,
  setAdminPending,
  setAdminError,
} from '../slices/adminSlice';
export const GetCustomers = (): AdminThunk => async (dispatch, getState) => {
  if (getState().admin.pending.customers) return false;
  dispatch(setAdminPending({ key: 'customers', value: true }));
  dispatch(setAdminError(null));
  try {
    const { data } = await api.get<{ customers: AdminCustomer[]; pages: number }>(
      '/admin/customers',
    );
    const customers = [...data.customers];
    for (let page = 2; page <= data.pages; page++) {
      const response = await api.get<{ customers: AdminCustomer[] }>('/admin/customers', {
        params: { page },
      });
      customers.push(...response.data.customers);
    }
    dispatch(setAdminCustomers(customers));
    return true;
  } catch (error) {
    dispatch(setAdminError(errorMessage(error)));
    return false;
  } finally {
    dispatch(setAdminPending({ key: 'customers', value: false }));
  }
};
export const SetCustomerActive =
  (id: string, active: boolean): AdminThunk =>
  async (dispatch, getState) => {
    const customer =
      getState().admin.customers.find((entry) => entry.id === id) ||
      (getState().admin.customerDetail?.customer.id === id
        ? getState().admin.customerDetail?.customer
        : undefined);
    const key = 'customer-' + id;
    if (!customer || getState().admin.pending[key]) return false;
    dispatch(setAdminPending({ key, value: true }));
    try {
      const { data } = await api.patch<{ customer: AdminCustomer }>(
        '/admin/customers/' + encodeURIComponent(id),
        { active, version: customer.version },
      );
      dispatch(replaceAdminCustomer(data.customer));
      toast.success(active ? 'Customer activated.' : 'Customer deactivated.');
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
      return false;
    } finally {
      dispatch(setAdminPending({ key, value: false }));
    }
  };
export const DeleteCustomer =
  (id: string): AdminThunk =>
  async (dispatch, getState) => {
    const customer =
      getState().admin.customers.find((entry) => entry.id === id) ||
      (getState().admin.customerDetail?.customer.id === id
        ? getState().admin.customerDetail?.customer
        : undefined);
    const key = 'customer-' + id;
    if (!customer || getState().admin.pending[key]) return false;
    dispatch(setAdminPending({ key, value: true }));
    try {
      await api.delete('/admin/customers/' + encodeURIComponent(id), {
        params: { version: customer.version },
      });
      dispatch(removeAdminCustomer(id));
      toast.success('Customer deleted.');
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
      return false;
    } finally {
      dispatch(setAdminPending({ key, value: false }));
    }
  };

let latestDetailRequest = 0;
export const GetCustomerDetail =
  (id: string, page = 1): AdminThunk =>
  async (dispatch) => {
    const request = ++latestDetailRequest;
    const key = 'customer-detail';
    dispatch(setAdminPending({ key, value: true }));
    dispatch(setAdminError(null));
    try {
      const { data } = await api.get<AdminCustomerDetail>(
        '/admin/customers/' + encodeURIComponent(id),
        { params: { page } },
      );
      if (request !== latestDetailRequest) return false;
      dispatch(setCustomerDetail(data));
      return true;
    } catch (error) {
      if (request === latestDetailRequest) dispatch(setAdminError(errorMessage(error)));
      return false;
    } finally {
      if (request === latestDetailRequest) dispatch(setAdminPending({ key, value: false }));
    }
  };
