import toast from 'react-hot-toast';
import type { AppThunk } from '../store';
import type { Address, Order, Review } from '@/types';
import { products } from '@/data/products';
import { calculateCart } from '@/lib/pricing';
import { errorMessage, staticRequest } from '@/lib/static-request';
import {
  upsertAddress,
  deleteAddress,
  makeDefaultAddress,
  toggleWishlist,
  addOrder,
  addReview,
  cancelOrder,
  setAccountLoading,
  setAccountError,
} from '../slices/accountSlice';
import { clearCart } from '../slices/cartSlice';
export const SaveAddress =
  (address: Address): AppThunk<Promise<boolean>> =>
  async (dispatch, getState) => {
    dispatch(setAccountLoading());
    try {
      if (
        !address.name.trim() ||
        !address.street.trim() ||
        !address.city.trim() ||
        !address.province ||
        !address.phone.trim()
      )
        throw new Error('Complete the required address fields.');
      const data = await staticRequest({
        ...address,
        id: address.id || crypto.randomUUID(),
        isDefault: address.isDefault || getState().account.addresses.length === 0,
      });
      dispatch(upsertAddress(data));
      toast.success('Address saved');
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
      dispatch(setAccountError(errorMessage(error)));
      return false;
    } finally {
      dispatch(setAccountLoading(false));
    }
  };
export const DeleteAddress =
  (id: string): AppThunk =>
  (dispatch) => {
    dispatch(deleteAddress(id));
    toast.success('Address removed');
  };
export const MakeDefaultAddress =
  (id: string): AppThunk =>
  (dispatch) => {
    dispatch(makeDefaultAddress(id));
    toast.success('Default address updated');
  };
export const ToggleWishlist =
  (id: string): AppThunk =>
  (dispatch) => {
    dispatch(toggleWishlist(id));
  };
export const PlaceOrder =
  (
    address: Address,
    payment: Order['payment'],
    delivery: number,
    saveAddress: boolean,
  ): AppThunk<Promise<string | null>> =>
  async (dispatch, getState) => {
    dispatch(setAccountLoading());
    try {
      const { lines, coupon } = getState().cart;
      if (!lines.length) throw new Error('Your bag is empty.');
      if (
        !address.name.trim() ||
        !address.street.trim() ||
        !address.city.trim() ||
        !address.phone.trim()
      )
        throw new Error('Complete the delivery details.');
      // Recalculate here rather than accepting totals from the form.
      const totals = calculateCart(lines, products, coupon, delivery);
      const id = `AB-${Date.now().toString().slice(-7)}`;
      const now = new Date().toISOString();
      const order: Order = {
        id,
        placedAt: now,
        status: 'Order placed',
        lines: structuredClone(lines),
        delivery,
        total: totals.total,
        subtotal: totals.subtotal,
        productSavings: totals.productSavings,
        bundleSavings: totals.bundleSavings,
        couponSavings: totals.couponSavings,
        couponCode: totals.couponValid ? (coupon?.code ?? null) : null,
        address: { ...address, id: address.id || crypto.randomUUID() },
        payment,
        tracking: `TRK-${id}-LOCAL`,
        isSample: false,
        products: structuredClone(
          products.filter((p) =>
            lines.some((l) =>
              l.kind === 'bundle' ? l.productIds.includes(p.id) : l.productId === p.id,
            ),
          ),
        ),
        milestones: ['Order placed', 'Confirmed', 'Packed', 'In transit', 'Delivered'].map(
          (label, i) => ({ label: label as Order['status'], date: i === 0 ? now : null }),
        ),
      };
      await staticRequest(order);
      dispatch(addOrder(order));
      if (saveAddress) dispatch(upsertAddress(order.address));
      dispatch(clearCart());
      toast.success('Order saved locally');
      return id;
    } catch (error) {
      toast.error(errorMessage(error));
      dispatch(setAccountError(errorMessage(error)));
      return null;
    } finally {
      dispatch(setAccountLoading(false));
    }
  };
export const SubmitReview =
  (review: Omit<Review, 'id' | 'date' | 'sample'>): AppThunk<Promise<boolean>> =>
  async (dispatch) => {
    dispatch(setAccountLoading());
    try {
      if (
        !review.name.trim() ||
        !review.title.trim() ||
        review.message.trim().length < 10 ||
        review.rating < 1 ||
        review.rating > 5
      )
        throw new Error('Complete your review and choose a star rating.');
      const data = await staticRequest({
        ...review,
        id: crypto.randomUUID(),
        date: new Date().toISOString(),
        sample: false,
      });
      dispatch(addReview(data));
      toast.success('Review saved');
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
      return false;
    } finally {
      dispatch(setAccountLoading(false));
    }
  };
export const CancelOrder =
  (id: string): AppThunk =>
  (dispatch, getState) => {
    const order = getState().account.orders.find((o) => o.id === id);
    if (!order || !['Order placed', 'Confirmed'].includes(order.status)) {
      toast.error('This order cannot be cancelled at its current stage.');
      return;
    }
    dispatch(cancelOrder(id));
    toast.success('Order cancelled locally');
  };
