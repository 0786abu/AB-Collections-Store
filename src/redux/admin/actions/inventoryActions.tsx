import { nanoid } from '@reduxjs/toolkit';
import toast from 'react-hot-toast';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/static-request';
import type {
  AdminProduct,
  StockAdjustment,
  StockAdjustmentPage,
} from '@/components/admin/lib/types';
import type { AdminThunk } from '../store';
import {
  addStockAdjustment,
  upsertAdminProduct,
  setAdminPending,
  setAdminError,
  stockHistoryStarted,
  stockHistoryReceived,
  stockHistoryFailed,
  stockHistoryFinished,
} from '../slices/adminSlice';

export const GetStockAdjustments =
  (page = 1, productId = '', silent = false): AdminThunk =>
  async (dispatch, getState) => {
    const requestId = nanoid();
    dispatch(stockHistoryStarted({ requestId, page, productId, silent }));
    try {
      const { data } = await api.get<StockAdjustmentPage>('/admin/inventory', {
        params: { page, ...(productId ? { productId } : {}) },
      });
      if (getState().admin.stockHistory.requestId !== requestId) return false;
      if (data.page > data.pages)
        return await dispatch(GetStockAdjustments(data.pages, productId, silent));
      dispatch(stockHistoryReceived({ requestId, data }));
      return true;
    } catch (error) {
      dispatch(stockHistoryFailed({ requestId, message: errorMessage(error) }));
      return false;
    } finally {
      dispatch(stockHistoryFinished(requestId));
    }
  };

export const AdjustStock =
  (adjustment: Pick<StockAdjustment, 'productId' | 'delta' | 'reason' | 'note'>): AdminThunk =>
  async (dispatch, getState) => {
    if (getState().admin.pending.stock) return false;
    dispatch(setAdminPending({ key: 'stock', value: true }));
    dispatch(setAdminError(null));
    try {
      const product = getState().admin.products.find((entry) => entry.id === adjustment.productId);
      if (
        !product ||
        !Number.isSafeInteger(product.version) ||
        !Number.isSafeInteger(adjustment.delta) ||
        !adjustment.delta ||
        !adjustment.reason.trim()
      )
        throw new Error(
          'Select a product, a whole quantity and a reason. Reload products if needed.',
        );
      const { data } = await api.post<{ product: AdminProduct; adjustment: StockAdjustment }>(
        '/admin/inventory',
        {
          productId: product.id,
          version: product.version,
          delta: adjustment.delta,
          reason: adjustment.reason,
          note: adjustment.note,
        },
      );
      dispatch(upsertAdminProduct(data.product));
      dispatch(addStockAdjustment(data.adjustment));
      toast.success('Stock adjusted and history saved.');
      await dispatch(GetStockAdjustments(1, getState().admin.stockHistory.productId, true));
      return true;
    } catch (error) {
      const message = errorMessage(error);
      dispatch(setAdminError(message));
      toast.error(message);
      return false;
    } finally {
      dispatch(setAdminPending({ key: 'stock', value: false }));
    }
  };
