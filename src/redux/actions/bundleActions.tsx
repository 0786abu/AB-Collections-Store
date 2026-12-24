import { SaveCartBundle } from './cartActions';
import type { Product } from '@/types';
import toast from 'react-hot-toast';
import type { AppThunk } from '../store';
import { products } from '@/data/products';

import {
  setBundleSelection,
  toggleBundleProduct,
  setEditingBundle,
  setBundleLoading,
  resetBundle,
} from '../slices/bundleSlice';

export const ToggleBundleItem =
  (id: string, product?: Product): AppThunk =>
  (dispatch, getState) => {
    const p = product?.id === id ? product : products.find((p) => p.id === id);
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
  (
    requestedQuantity?: number,
    _availableProducts: Product[] = products,
  ): AppThunk<Promise<boolean>> =>
  async (dispatch, getState) => {
    dispatch(setBundleLoading(true));
    try {
      const { selectedIds, editingId } = getState().bundle;
      const old = getState().cart.lines.find((line) => line.id === editingId);
      const result = await dispatch(
        SaveCartBundle(
          selectedIds,
          old?.quantity ?? requestedQuantity ?? 1,
          editingId ?? undefined,
        ),
      );
      if (result) dispatch(resetBundle());
      return result;
    } finally {
      dispatch(setBundleLoading(false));
    }
  };
