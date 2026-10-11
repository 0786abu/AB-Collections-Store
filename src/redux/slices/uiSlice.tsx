import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
const uiSlice = createSlice({
  name: 'UI',
  initialState: {
    hydrated: false,
    mobileMenu: false,
    cartDrawer: false,
    compareIds: [] as string[],
  },
  reducers: {
    setHydrated: (s, a: PayloadAction<boolean>) => {
      s.hydrated = a.payload;
    },
    setMobileMenu: (s, a: PayloadAction<boolean>) => {
      s.mobileMenu = a.payload;
    },
    setCartDrawer: (s, a: PayloadAction<boolean>) => {
      s.cartDrawer = a.payload;
    },
    toggleCompare: (s, a: PayloadAction<string>) => {
      s.compareIds = s.compareIds.includes(a.payload)
        ? s.compareIds.filter((id) => id !== a.payload)
        : [...s.compareIds, a.payload].slice(-3);
    },
    clearCompare: (s) => {
      s.compareIds = [];
    },
  },
});
export const { setHydrated, setMobileMenu, setCartDrawer, toggleCompare, clearCompare } =
  uiSlice.actions;
export default uiSlice.reducer;
