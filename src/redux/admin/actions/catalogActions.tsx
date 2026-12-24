import { GetProducts } from './productActions';
import toast from 'react-hot-toast';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/static-request';
import type { AdminCatalogItem, AdminState, CatalogType } from '@/components/admin/lib/types';
import type { AdminThunk } from '../store';
import {
  setCatalog,
  upsertCatalogItem,
  removeCatalogItem,
  setAdminPending,
  setAdminError,
} from '../slices/adminSlice';
type CatalogInput = {
  id: string;
  name: string;
  type: CatalogType;
  active?: boolean;
  version?: number;
};
export const GetCatalog = (): AdminThunk => async (dispatch, getState) => {
  if (getState().admin.pending.catalog) return false;
  dispatch(setAdminPending({ key: 'catalog', value: true }));
  dispatch(setAdminError(null));
  try {
    const { data } =
      await api.get<Pick<AdminState, 'categories' | 'brands' | 'attributes'>>('/admin/catalog');
    dispatch(setCatalog(data));
    return true;
  } catch (error) {
    const message = errorMessage(error);
    dispatch(setAdminError(message));
    toast.error(message);
    return false;
  } finally {
    dispatch(setAdminPending({ key: 'catalog', value: false }));
  }
};
export const CreateCatalogItem =
  (item: CatalogInput, image: File | null = null): AdminThunk =>
  async (dispatch, getState) => {
    if (getState().admin.pending.catalogWrite) return false;
    dispatch(setAdminPending({ key: 'catalogWrite', value: true }));
    dispatch(setAdminError(null));
    try {
      const form = new FormData();
      form.append(
        'data',
        JSON.stringify({ name: item.name, type: item.type, active: item.active }),
      );
      if (image) form.append('image0', image);
      const { data } = await api.post<{ item: AdminCatalogItem; message: string }>(
        '/admin/catalog',
        form,
      );
      dispatch(upsertCatalogItem(data.item));
      toast.success(data.message);
      return true;
    } catch (error) {
      const message = errorMessage(error);
      dispatch(setAdminError(message));
      toast.error(message);
      return false;
    } finally {
      dispatch(setAdminPending({ key: 'catalogWrite', value: false }));
    }
  };
export const UpdateCatalogItem =
  (item: CatalogInput, image: File | null = null): AdminThunk =>
  async (dispatch, getState) => {
    if (getState().admin.pending.catalogWrite) return false;
    dispatch(setAdminPending({ key: 'catalogWrite', value: true }));
    dispatch(setAdminError(null));
    try {
      const form = new FormData();
      form.append(
        'data',
        JSON.stringify({
          name: item.name,
          type: item.type,
          active: item.active,
          version: item.version,
        }),
      );
      if (image) form.append('image0', image);
      const { data } = await api.put<{ item: AdminCatalogItem; message: string }>(
        '/admin/catalog/' + encodeURIComponent(item.id),
        form,
      );
      dispatch(upsertCatalogItem(data.item));
      if (item.type !== 'attribute') await dispatch(GetProducts());
      toast.success(data.message);
      return true;
    } catch (error) {
      const message = errorMessage(error);
      dispatch(setAdminError(message));
      toast.error(message);
      return false;
    } finally {
      dispatch(setAdminPending({ key: 'catalogWrite', value: false }));
    }
  };
export const DeleteCatalogItem =
  (item: CatalogInput): AdminThunk =>
  async (dispatch, getState) => {
    if (getState().admin.pending.catalogWrite) return false;
    dispatch(setAdminPending({ key: 'catalogWrite', value: true }));
    dispatch(setAdminError(null));
    try {
      const { data } = await api.delete<{ message: string }>(
        '/admin/catalog/' + encodeURIComponent(item.id) + '?version=' + item.version,
      );
      dispatch(removeCatalogItem({ id: item.id, type: item.type }));
      toast.success(data.message);
      return true;
    } catch (error) {
      const message = errorMessage(error);
      dispatch(setAdminError(message));
      toast.error(message);
      return false;
    } finally {
      dispatch(setAdminPending({ key: 'catalogWrite', value: false }));
    }
  };
