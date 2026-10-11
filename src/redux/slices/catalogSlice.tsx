import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { CatalogFilters, Product, SortOrder } from '@/types';
import { DEFAULT_FILTERS } from '@/lib/catalog';
const initialState = {
  products: [] as Product[],
  loading: false,
  error: null as string | null,
  filters: { ...DEFAULT_FILTERS },
  sort: 'recommended' as SortOrder,
};
const catalogSlice = createSlice({
  name: 'Catalog',
  initialState,
  reducers: {
    setProducts: (state, action: PayloadAction<Product[]>) => {
      state.products = action.payload;
      state.loading = false;
      state.error = null;
    },
    setProductLoading: (state, action: PayloadAction<boolean | undefined>) => {
      state.loading = action.payload ?? true;
    },
    setCatalogError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    setFilters: (state, action: PayloadAction<Partial<CatalogFilters>>) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    resetFilters: (state) => {
      state.filters = { ...DEFAULT_FILTERS };
    },
    setSort: (state, action: PayloadAction<SortOrder>) => {
      state.sort = action.payload;
    },
  },
});
export const {
  setProducts,
  setProductLoading,
  setCatalogError,
  setFilters,
  resetFilters,
  setSort,
} = catalogSlice.actions;
export default catalogSlice.reducer;
