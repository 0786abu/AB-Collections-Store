import { api } from '@/lib/api';
import { errorMessage } from '@/lib/static-request';
import toast from 'react-hot-toast';
import type { UnknownAction } from '@reduxjs/toolkit';
import type { AdminThunk } from '../store';
import * as slice from '../slices/adminSlice';
import type {
  AdminState,
  AdminProduct,
  PartnerPair,
  AdminProfile,
  PaymentStatus,
} from '@/components/admin/lib/types';
import { ORDER_STEPS } from '@/components/admin/lib/types';
import { reservedStock, orderQuantity, slugify } from '@/components/admin/lib/utils';
import type { OrderStatus } from '@/types';

/** Replace this function with your Axios request. Actions own validation/loading/toasts. */
async function staticRequest<T>(value: T) {
  await new Promise((resolve) => setTimeout(resolve, 160));
  return value;
}
type Commit = (state: AdminState) => UnknownAction[];
const run =
  (key: string, message: string, commit: Commit): AdminThunk =>
  async (dispatch, getState) => {
    if (getState().admin.pending[key]) return false;
    dispatch(slice.setAdminPending({ key, value: true }));
    dispatch(slice.setAdminError(null));
    try {
      const changes = commit(getState().admin);
      await staticRequest(changes);
      changes.forEach((change) => dispatch(change));
      toast.success(message);
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Please try again.';
      dispatch(slice.setAdminError(message));
      toast.error(message);
      return false;
    } finally {
      dispatch(slice.setAdminPending({ key, value: false }));
    }
  };
export {
  SaveProduct,
  CreateProduct,
  UpdateProduct,
  DeleteProduct,
  GetProducts,
  GetProduct,
  PublishProducts,
} from './productActions';
export { AdjustStock, GetStockAdjustments } from './inventoryActions';
export { UpdateOrderStatus, SaveOrderDetails } from './orderActions';
export { SetCustomerActive, DeleteCustomer, GetCustomers } from './customerActions';
export const SaveDeliverySettings = (
  delivery: AdminState['delivery'],
  paymentMethods: AdminState['paymentMethods'],
): AdminThunk =>
  run('delivery', 'Delivery and payment preferences saved', () => {
    if (
      !delivery.some((d) => d.enabled) ||
      (!paymentMethods.cod && !paymentMethods.bank) ||
      delivery.some((d) => !Number.isFinite(d.price) || d.price < 0)
    )
      throw new Error('Enable a delivery and payment method with valid charges.');
    return [slice.setDelivery({ delivery, paymentMethods })];
  });
export const SaveAdminProfile = (profile: AdminProfile): AdminThunk =>
  run('profile', 'Profile saved', () => {
    if (!profile.name.trim() || !/^\S+@\S+\.\S+$/.test(profile.email))
      throw new Error('Enter your name and a valid email address.');
    return [slice.setAdminProfile(profile)];
  });
