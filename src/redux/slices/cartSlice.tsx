import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { CartLine, Coupon } from '@/types';
const initialState = {
  lines: [] as CartLine[],
  coupon: null as Coupon | null,
  loading: false,
  error: null as string | null,
};
const cartSlice = createSlice({
  name: 'Cart',
  initialState,
  reducers: {
    setCart: (state, action: PayloadAction<CartLine[]>) => {
      state.lines = action.payload;
      state.error = null;
    },
    addCartLine: (state, action: PayloadAction<CartLine>) => {
      const line = action.payload;
      const existing = state.lines.find(
        (x) => line.kind === 'product' && x.kind === 'product' && x.productId === line.productId,
      );
      if (existing) existing.quantity += line.quantity;
      else state.lines.push(line);
    },
    replaceCartLine: (state, action: PayloadAction<CartLine>) => {
      const i = state.lines.findIndex((x) => x.id === action.payload.id);
      if (i >= 0) state.lines[i] = action.payload;
    },
    removeCartLine: (state, action: PayloadAction<string>) => {
      state.lines = state.lines.filter((x) => x.id !== action.payload);
      if (!state.lines.length) state.coupon = null;
    },
    setLineQuantity: (state, action: PayloadAction<{ id: string; quantity: number }>) => {
      const line = state.lines.find((x) => x.id === action.payload.id);
      if (line) line.quantity = Math.max(1, Math.floor(action.payload.quantity));
    },
    setCoupon: (state, action: PayloadAction<Coupon | null>) => {
      state.coupon = action.payload;
    },
    setCartLoading: (state, action: PayloadAction<boolean | undefined>) => {
      state.loading = action.payload ?? true;
    },
    setCartError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    clearCart: (state) => {
      state.lines = [];
      state.coupon = null;
    },
  },
});
export const {
  setCart,
  addCartLine,
  replaceCartLine,
  removeCartLine,
  setLineQuantity,
  setCoupon,
  setCartLoading,
  setCartError,
  clearCart,
} = cartSlice.actions;
export default cartSlice.reducer;
