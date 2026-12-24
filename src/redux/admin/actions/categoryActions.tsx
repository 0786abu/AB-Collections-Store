import toast from 'react-hot-toast';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/static-request';
import type { AdminCategory } from '@/components/admin/lib/types';
import type { AdminThunk } from '../store';
import {
  setCategories,
  upsertCategory,
  removeCategory,
  setAdminPending,
  setAdminError,
} from '../slices/adminSlice';
import { GetProducts } from './productActions';
export const GetCategories = (): AdminThunk => async (dispatch, getState) => {
  if (getState().admin.pending.categories) return false;
  dispatch(setAdminPending({ key: 'categories', value: true }));
  dispatch(setAdminError(null));
  try {
    const { data } = await api.get<{ categories: AdminCategory[] }>('/admin/categories');
    dispatch(setCategories(data.categories));
    return true;
  } catch (error) {
    const message = errorMessage(error);
    dispatch(setAdminError(message));
    toast.error(message);
    return false;
  } finally {
    dispatch(setAdminPending({ key: 'categories', value: false }));
  }
};
export const CreateCategory =
  (category: AdminCategory, image: File | null): AdminThunk =>
  async (dispatch, getState) => {
    if (getState().admin.pending.category) return false;
    dispatch(setAdminPending({ key: 'category', value: true }));
    dispatch(setAdminError(null));
    try {
      const form = new FormData();
      form.append('data', JSON.stringify({ name: category.name }));
      if (image) form.append('image0', image);
      const { data } = await api.post<{ category: AdminCategory; message: string }>(
        '/admin/categories',
        form,
      );
      dispatch(upsertCategory(data.category));

      toast.success(data.message);
      return true;
    } catch (error) {
      const message = errorMessage(error);
      dispatch(setAdminError(message));
      toast.error(message);
      return false;
    } finally {
      dispatch(setAdminPending({ key: 'category', value: false }));
    }
  };
export const UpdateCategory =
  (category: AdminCategory, image: File | null): AdminThunk =>
  async (dispatch, getState) => {
    if (getState().admin.pending.category) return false;
    dispatch(setAdminPending({ key: 'category', value: true }));
    dispatch(setAdminError(null));
    try {
      const form = new FormData();
      form.append('data', JSON.stringify({ name: category.name, version: category.version }));
      if (image) form.append('image0', image);
      const { data } = await api.put<{ category: AdminCategory; message: string }>(
        '/admin/categories/' + encodeURIComponent(category.id),
        form,
      );
      dispatch(upsertCategory(data.category));
      await dispatch(GetProducts());
      toast.success(data.message);
      return true;
    } catch (error) {
      const message = errorMessage(error);
      dispatch(setAdminError(message));
      toast.error(message);
      return false;
    } finally {
      dispatch(setAdminPending({ key: 'category', value: false }));
    }
  };
export const DeleteCategory =
  (category: AdminCategory): AdminThunk =>
  async (dispatch, getState) => {
    if (getState().admin.pending.category) return false;
    dispatch(setAdminPending({ key: 'category', value: true }));
    dispatch(setAdminError(null));
    try {
      const { data } = await api.delete<{ message: string }>(
        '/admin/categories/' + encodeURIComponent(category.id) + '?version=' + category.version,
      );
      dispatch(removeCategory(category.id));
      toast.success(data.message);
      return true;
    } catch (error) {
      const message = errorMessage(error);
      dispatch(setAdminError(message));
      toast.error(message);
      return false;
    } finally {
      dispatch(setAdminPending({ key: 'category', value: false }));
    }
  };
