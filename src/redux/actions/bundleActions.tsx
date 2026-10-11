import toast from 'react-hot-toast';
import type { AppThunk } from '../store';
import { products } from '@/data/products';
import { validateBundle, bundlePercent } from '@/lib/pricing';
import { errorMessage, staticRequest } from '@/lib/static-request';
import {
  setBundleSelection,
  toggleBundleProduct,
  setEditingBundle,
  setBundleLoading,
  setBundleError,
  resetBundle,
} from '../slices/bundleSlice';
import { addCartLine, replaceCartLine } from '../slices/cartSlice';
export const ToggleBundleItem =
  (id: string): AppThunk =>
  (dispatch, getState) => {
    const p = products.find((p) => p.id === id);
    if (!p?.bundleEligible || p.stock === 0) {
      toast.error('This item is not available for a bundle.');
      return;
    }
    const selected = getState().bundle.selectedIds;
    if (selected.length === 5 && !selected.includes(id)) {
      toast.error('Your bundle is full. Remove an item to choose another.');
      return;
    }
    dispatch(toggleBundleProduct(id));
  };
export const StartBundle =
  (ids: string[] = []): AppThunk =>
  (dispatch) => {
    dispatch(setEditingBundle(null));
    dispatch(setBundleSelection(ids));
  };
export const EditBundle =
  (id: string): AppThunk =>
  (dispatch, getState) => {
    const line = getState().cart.lines.find((x) => x.id === id);
    if (line?.kind !== 'bundle') return;
    dispatch(setBundleSelection(line.productIds));
    dispatch(setEditingBundle(id));
  };
export const AddBundleToCart =
  (requestedQuantity?: number): AppThunk<Promise<boolean>> =>
  async (dispatch, getState) => {
    dispatch(setBundleLoading());
    try {
      const { selectedIds, editingId } = getState().bundle;
      validateBundle(selectedIds, products);
      const old = getState().cart.lines.find((x) => x.id === editingId);
      const quantity = old?.quantity ?? requestedQuantity ?? 1;
      if (
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        selectedIds.some((id) => quantity > (products.find((p) => p.id === id)?.stock ?? 0))
      )
        throw new Error('Requested bundle quantity is unavailable.');
      const line = await staticRequest({
        id: editingId ?? `bundle-${crypto.randomUUID()}`,
        kind: 'bundle' as const,
        productIds: [...selectedIds],
        quantity,
        name: 'Your essentials bundle',
      });
      if (editingId) dispatch(replaceCartLine(line));
      else dispatch(addCartLine(line));
      toast.success(
        `${editingId ? 'Bundle updated' : 'Bundle added'} · ${bundlePercent(selectedIds.length)}% saved`,
      );
      dispatch(resetBundle());
      return true;
    } catch (error) {
      const message = errorMessage(error);
      toast.error(message);
      dispatch(setBundleError(message));
      return false;
    } finally {
      dispatch(setBundleLoading(false));
    }
  };
