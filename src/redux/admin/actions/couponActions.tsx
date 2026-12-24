import toast from 'react-hot-toast';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/static-request';
import type { AdminCoupon } from '@/components/admin/lib/types';
import type { AdminThunk } from '../store';
import {
  setCoupons,
  upsertCoupon,
  removeCoupon,
  setAdminError,
  setAdminPending,
} from '../slices/adminSlice';
export const GetCoupons = (): AdminThunk => async (dispatch) => {
  dispatch(setAdminPending({ key: 'coupons', value: true }));
  dispatch(setAdminError(null));
  try {
    const { data } = await api.get<{ coupons: AdminCoupon[] }>('/admin/coupons');
    dispatch(setCoupons(data.coupons));
    return true;
  } catch (error) {
    const message = errorMessage(error);
    dispatch(setAdminError(message));
    toast.error(message);
    return false;
  } finally {
    dispatch(setAdminPending({ key: 'coupons', value: false }));
  }
};
export const SaveCoupon =
  (coupon: AdminCoupon): AdminThunk<Promise<string | false>> =>
  async (dispatch, getState) => {
    if (getState().admin.pending.coupon) return false;
    dispatch(setAdminPending({ key: 'coupon', value: true }));
    dispatch(setAdminError(null));
    try {
      const {
        code,
        percent,
        minimumEligible,
        expiresAt,
        active,
        usageLimit,
        perCustomer,
        version,
      } = coupon;
      const body = {
        code,
        percent,
        minimumEligible,
        expiresAt,
        active,
        usageLimit,
        perCustomer,
        ...(coupon.id ? { version } : {}),
      };
      const { data } = coupon.id
        ? await api.put<{ coupon: AdminCoupon; message: string }>(
            '/admin/coupons/' + encodeURIComponent(coupon.id),
            body,
          )
        : await api.post<{ coupon: AdminCoupon; message: string }>('/admin/coupons', body);
      dispatch(upsertCoupon(data.coupon));
      toast.success(data.message);
      return data.coupon.id;
    } catch (error) {
      const message = errorMessage(error);
      dispatch(setAdminError(message));
      toast.error(message);
      return false;
    } finally {
      dispatch(setAdminPending({ key: 'coupon', value: false }));
    }
  };
export const DeleteCoupon =
  (id: string): AdminThunk =>
  async (dispatch, getState) => {
    if (getState().admin.pending.coupon) return false;
    dispatch(setAdminPending({ key: 'coupon', value: true }));
    dispatch(setAdminError(null));
    try {
      const coupon = getState().admin.coupons.find((c) => c.id === id);
      if (!coupon) throw new Error('Reload the coupon list.');
      const { data } = await api.delete<{ message: string }>(
        '/admin/coupons/' + encodeURIComponent(id),
        { params: { version: coupon.version } },
      );
      dispatch(removeCoupon(id));
      toast.success(data.message);
      return true;
    } catch (error) {
      const message = errorMessage(error);
      dispatch(setAdminError(message));
      toast.error(message);
      return false;
    } finally {
      dispatch(setAdminPending({ key: 'coupon', value: false }));
    }
  };
