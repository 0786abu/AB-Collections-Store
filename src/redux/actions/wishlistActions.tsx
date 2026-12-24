import axios from 'axios';
import { nanoid } from '@reduxjs/toolkit';
import toast from 'react-hot-toast';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/static-request';
import type { WishlistPage, WishlistProduct, WishlistCategory, WishlistSort } from '@/types';
import type { AppThunk } from '../store';
import { ExpireSession } from './authActions';
import {
  wishlistStarted,
  wishlistReceived,
  wishlistFailed,
  wishlistFinished,
  wishlistIdsStarted,
  wishlistIdsReceived,
  wishlistIdsFinished,
  setWishlistPending,
  setWishlistError,
  wishlistSaved,
  wishlistRemoved,
} from '../slices/wishlistSlice';

export const GetWishlistIds = (): AppThunk<Promise<boolean>> => async (dispatch, getState) => {
  if (!getState().auth.authenticated) return false;
  const generation = getState().wishlist.generation;
  const requestId = nanoid();
  dispatch(wishlistIdsStarted(requestId));
  try {
    const { data } = await api.get<{ ids: string[] }>('/wishlist', { params: { idsOnly: '1' } });
    if (getState().wishlist.generation !== generation) return false;
    dispatch(wishlistIdsReceived({ requestId, ids: data.ids }));
    return true;
  } catch (error) {
    if (getState().wishlist.generation !== generation) return false;
    if (axios.isAxiosError(error) && error.response?.status === 401) dispatch(ExpireSession(false));
    else {
      dispatch(setWishlistError(errorMessage(error)));
      toast.error(errorMessage(error));
    }
    return false;
  } finally {
    if (getState().wishlist.generation === generation) dispatch(wishlistIdsFinished(requestId));
  }
};

export const GetWishlist =
  (
    page = 1,
    category: WishlistCategory = 'all',
    sort: WishlistSort = 'recent',
    silent = false,
  ): AppThunk<Promise<boolean>> =>
  async (dispatch, getState) => {
    if (!getState().auth.authenticated) return false;
    const generation = getState().wishlist.generation;
    const requestId = nanoid();
    dispatch(wishlistStarted({ requestId, page, category, sort, silent }));
    try {
      const { data } = await api.get<WishlistPage>('/wishlist', {
        params: { page, category, sort },
      });
      if (
        getState().wishlist.generation !== generation ||
        getState().wishlist.requestId !== requestId
      )
        return false;
      if (data.page > data.pages)
        return await dispatch(GetWishlist(data.pages, category, sort, silent));
      dispatch(wishlistReceived({ requestId, data }));
      return true;
    } catch (error) {
      if (getState().wishlist.generation !== generation) return false;
      if (axios.isAxiosError(error) && error.response?.status === 401)
        dispatch(ExpireSession(false));
      else dispatch(wishlistFailed({ requestId, message: errorMessage(error) }));
      return false;
    } finally {
      if (getState().wishlist.generation === generation) dispatch(wishlistFinished(requestId));
    }
  };

export const AddToWishlist =
  (productId: string): AppThunk<Promise<boolean>> =>
  async (dispatch, getState) => {
    if (!getState().auth.authenticated) {
      toast.error('Please sign in to save products to your wishlist.');
      return false;
    }
    if (getState().wishlist.pending[productId]) return false;
    const generation = getState().wishlist.generation;
    dispatch(setWishlistPending({ productId, value: true }));
    try {
      const { data } = await api.post<{ product: WishlistProduct }>('/wishlist', { productId });
      if (getState().wishlist.generation !== generation) return false;
      dispatch(wishlistSaved(data.product));
      toast.success('Saved to wishlist.');
      const state = getState().wishlist;
      if (state.loaded) await dispatch(GetWishlist(state.page, state.category, state.sort, true));
      else if (!state.idsLoaded) await dispatch(GetWishlistIds());
      return true;
    } catch (error) {
      if (getState().wishlist.generation !== generation) return false;
      dispatch(setWishlistError(errorMessage(error)));
      toast.error(errorMessage(error));
      if (axios.isAxiosError(error) && error.response?.status === 401)
        dispatch(ExpireSession(false));
      return false;
    } finally {
      if (getState().wishlist.generation === generation)
        dispatch(setWishlistPending({ productId, value: false }));
    }
  };

export const DeleteWishlistItem =
  (productId: string): AppThunk<Promise<boolean>> =>
  async (dispatch, getState) => {
    if (!getState().auth.authenticated) {
      toast.error('Please sign in to manage your wishlist.');
      return false;
    }
    if (getState().wishlist.pending[productId]) return false;
    const generation = getState().wishlist.generation;
    dispatch(setWishlistPending({ productId, value: true }));
    try {
      const { data } = await api.delete<{ productId: string }>('/wishlist', {
        data: { productId },
      });
      if (getState().wishlist.generation !== generation) return false;
      dispatch(wishlistRemoved(data.productId));
      toast.success('Removed from wishlist.');
      const state = getState().wishlist;
      if (state.loaded) await dispatch(GetWishlist(state.page, state.category, state.sort, true));
      else if (!state.idsLoaded) await dispatch(GetWishlistIds());
      return true;
    } catch (error) {
      if (getState().wishlist.generation !== generation) return false;
      dispatch(setWishlistError(errorMessage(error)));
      toast.error(errorMessage(error));
      if (axios.isAxiosError(error) && error.response?.status === 401)
        dispatch(ExpireSession(false));
      return false;
    } finally {
      if (getState().wishlist.generation === generation)
        dispatch(setWishlistPending({ productId, value: false }));
    }
  };

export const ToggleWishlist =
  (productId: string): AppThunk<Promise<boolean>> =>
  (dispatch, getState) =>
    getState().wishlist.ids.includes(productId)
      ? dispatch(DeleteWishlistItem(productId))
      : dispatch(AddToWishlist(productId));
