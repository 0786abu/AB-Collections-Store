import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
const initialState = {
  selectedIds: ['p001', 'p002', 'p003'] as string[],
  editingId: null as string | null,
  loading: false,
  error: null as string | null,
};
const bundleSlice = createSlice({
  name: 'Bundle',
  initialState,
  reducers: {
    setBundleSelection: (state, action: PayloadAction<string[]>) => {
      state.selectedIds = [...new Set(action.payload)].slice(0, 5);
      state.error = null;
    },
    toggleBundleProduct: (state, action: PayloadAction<string>) => {
      const id = action.payload;
      if (state.selectedIds.includes(id))
        state.selectedIds = state.selectedIds.filter((x) => x !== id);
      else if (state.selectedIds.length < 5) state.selectedIds.push(id);
    },
    setEditingBundle: (state, action: PayloadAction<string | null>) => {
      state.editingId = action.payload;
    },
    setBundleLoading: (state, action: PayloadAction<boolean | undefined>) => {
      state.loading = action.payload ?? true;
    },
    setBundleError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    resetBundle: (state) => {
      state.selectedIds = [];
      state.editingId = null;
      state.error = null;
    },
  },
});
export const {
  setBundleSelection,
  toggleBundleProduct,
  setEditingBundle,
  setBundleLoading,
  setBundleError,
  resetBundle,
} = bundleSlice.actions;
export default bundleSlice.reducer;
