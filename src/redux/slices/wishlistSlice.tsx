import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { WishlistPage, WishlistProduct, WishlistCategory, WishlistSort } from '@/types';
import { resetAccount } from './accountSlice';
const initialState = {
  products: [] as WishlistProduct[],
  ids: [] as string[],
  total: 0,
  totalSaved: 0,
  page: 1,
  pages: 1,
  category: 'all' as WishlistCategory,
  sort: 'recent' as WishlistSort,
  loading: false,
  loaded: false,
  idsLoading: false,
  idsLoaded: false,
  pending: {} as Record<string, boolean>,
  error: null as string | null,
  requestId: null as string | null,
  idsRequestId: null as string | null,
  generation: 0,
};
const wishlistSlice = createSlice({
  name: 'wishlist',
  initialState,
  reducers: {
    wishlistStarted: (
      state,
      {
        payload,
      }: PayloadAction<{
        requestId: string;
        page: number;
        category: WishlistCategory;
        sort: WishlistSort;
        silent: boolean;
      }>,
    ) => {
      state.requestId = payload.requestId;
      state.page = payload.page;
      state.category = payload.category;
      state.sort = payload.sort;
      state.loading = !payload.silent || !state.loaded;
      state.error = null;
    },
    wishlistReceived: (
      state,
      { payload }: PayloadAction<{ requestId: string; data: WishlistPage }>,
    ) => {
      if (state.requestId === payload.requestId) {
        Object.assign(state, payload.data);
        state.loaded = true;
        state.idsLoaded = true;
        state.idsRequestId = null;
        state.idsLoading = false;
      }
    },
    wishlistFailed: (state, { payload }: PayloadAction<{ requestId: string; message: string }>) => {
      if (state.requestId === payload.requestId) state.error = payload.message;
    },
    wishlistFinished: (state, { payload }: PayloadAction<string>) => {
      if (state.requestId === payload) state.loading = false;
    },
    wishlistIdsStarted: (state, { payload }: PayloadAction<string>) => {
      state.idsRequestId = payload;
      state.idsLoading = true;
    },
    wishlistIdsReceived: (
      state,
      { payload }: PayloadAction<{ requestId: string; ids: string[] }>,
    ) => {
      if (state.idsRequestId === payload.requestId) {
        state.ids = payload.ids;
        state.totalSaved = payload.ids.length;
        state.idsLoaded = true;
      }
    },
    wishlistIdsFinished: (state, { payload }: PayloadAction<string>) => {
      if (state.idsRequestId === payload) state.idsLoading = false;
    },
    setWishlistPending: (
      state,
      { payload }: PayloadAction<{ productId: string; value: boolean }>,
    ) => {
      state.pending[payload.productId] = payload.value;
      if (payload.value) state.error = null;
    },
    setWishlistError: (state, { payload }: PayloadAction<string>) => {
      state.error = payload;
    },
    wishlistSaved: (state, { payload }: PayloadAction<WishlistProduct>) => {
      if (!state.ids.includes(payload.id)) {
        state.ids.unshift(payload.id);
        if (state.category === 'all') state.total += 1;
      }
      state.totalSaved = state.ids.length;
      const existing = state.products.findIndex((product) => product.id === payload.id);
      if (existing >= 0) state.products[existing] = payload;
      else if (state.page === 1 && state.category === 'all' && state.sort === 'recent')
        state.products = [payload, ...state.products].slice(0, 12);
      state.requestId = null;
      state.idsRequestId = null;
      state.loading = false;
      state.idsLoading = false;
    },
    wishlistRemoved: (state, { payload }: PayloadAction<string>) => {
      const visible = state.products.some((product) => product.id === payload);
      if (state.ids.includes(payload) && (visible || state.category === 'all'))
        state.total = Math.max(0, state.total - 1);
      state.ids = state.ids.filter((id) => id !== payload);
      state.products = state.products.filter((product) => product.id !== payload);
      state.totalSaved = state.ids.length;
      state.requestId = null;
      state.idsRequestId = null;
      state.loading = false;
      state.idsLoading = false;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(resetAccount, (state) => ({
      ...initialState,
      generation: state.generation + 1,
    }));
  },
});
export const {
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
} = wishlistSlice.actions;
export default wishlistSlice.reducer;
