import toast from 'react-hot-toast';
import type { AppThunk } from '../store';
import { products } from '@/data/products';
import { calculateCart, findCoupon } from '@/lib/pricing';
import { errorMessage, staticRequest } from '@/lib/static-request';
import {
  addCartLine,
  removeCartLine,
  setLineQuantity,
  setCoupon,
  setCartLoading,
  setCartError,
} from '../slices/cartSlice';
export const AddToCart =
  (productId: string, quantity = 1): AppThunk<Promise<boolean>> =>
  async (dispatch, getState) => {
    dispatch(setCartLoading());
    try {
      const product = products.find((p) => p.id === productId);
      if (!product) throw new Error('Product unavailable.');
      const current = getState()
        .cart.lines.filter((x) => x.kind === 'product' && x.productId === productId)
        .reduce((n, x) => n + x.quantity, 0);
      if (quantity < 1 || !Number.isInteger(quantity) || current + quantity > product.stock)
        throw new Error('Requested quantity is unavailable.');
      const data = await staticRequest({
        id: `item-${productId}`,
        kind: 'product' as const,
        productId,
        quantity,
      });
      dispatch(addCartLine(data));
      toast.success('Added to your bag');
      return true;
    } catch (error) {
      const message = errorMessage(error);
      toast.error(message);
      dispatch(setCartError(message));
      return false;
    } finally {
      dispatch(setCartLoading(false));
    }
  };
export const RemoveFromCart =
  (id: string): AppThunk =>
  (dispatch) => {
    dispatch(removeCartLine(id));
    toast.success('Removed from your bag');
  };
export const UpdateCartQuantity =
  (id: string, quantity: number): AppThunk =>
  (dispatch, getState) => {
    const line = getState().cart.lines.find((x) => x.id === id);
    if (!line) return;
    const ids = line.kind === 'bundle' ? line.productIds : [line.productId];
    const available = Math.min(...ids.map((pid) => products.find((p) => p.id === pid)?.stock ?? 0));
    if (quantity < 1 || quantity > available) {
      toast.error(`Choose a quantity between 1 and ${available}.`);
      return;
    }
    dispatch(setLineQuantity({ id, quantity }));
  };
export const ApplyCoupon =
  (code: string): AppThunk<Promise<boolean>> =>
  async (dispatch, getState) => {
    dispatch(setCartLoading());
    try {
      const coupon = findCoupon(code);
      if (!coupon) throw new Error('This coupon code is not valid. Try WELCOME10.');
      const totals = calculateCart(getState().cart.lines, products, coupon);
      if (totals.eligibleSubtotal === 0)
        throw new Error(
          'Coupons apply to full-price individual items. Your bundles and sale prices stay as they are.',
        );
      if (!totals.couponValid)
        throw new Error(
          `Eligible items must total at least Rs. ${coupon.minimumEligible.toLocaleString()}.`,
        );
      await staticRequest(coupon);
      dispatch(setCoupon(coupon));
      toast.success(`${coupon.code} applied to eligible items`);
      return true;
    } catch (error) {
      const message = errorMessage(error);
      dispatch(setCartError(message));
      toast.error(message);
      return false;
    } finally {
      dispatch(setCartLoading(false));
    }
  };
