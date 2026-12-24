import { calculateCart } from '@/lib/pricing';
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { CartLine, Coupon, Product } from '@/types';
const initialState = {
  lines: [] as CartLine[],
  products: [] as Product[],
  lineProducts: {} as Record<string, Product[]>,
  summary: calculateCart([], []),
  limits: {} as Record<string, number>,
  version: 0,
  checkoutOrder: null as string | null,
  pending: {} as Record<string, boolean>,
  coupon: null as Coupon | null,
  loading: false,
  error: null as string | null,
};
const cartSlice = createSlice({
  name: 'Cart',
  initialState,
  reducers: {
    receiveCart: (
      state,
      action: PayloadAction<{
        lines: CartLine[];
        lineProducts: Record<string, Product[]>;
        summary: ReturnType<typeof calculateCart>;
        products: Product[];
        coupon: Coupon | null;
        limits: Record<string, number>;
        version: number;
        checkoutOrder?: string | null;
      }>,
    ) => {
      if (action.payload.version < state.version) return;
      state.lines = action.payload.lines;
      state.products = action.payload.products;
      state.lineProducts = action.payload.lineProducts;
      state.summary = action.payload.summary;
      state.coupon = action.payload.coupon;
      state.limits = action.payload.limits;
      state.version = action.payload.version;
      state.checkoutOrder = action.payload.checkoutOrder || null;
      state.error = null;
    },
    setCartPending: (state, action: PayloadAction<{ key: string; value: boolean }>) => {
      state.pending[action.payload.key] = action.payload.value;
      state.loading = Object.values(state.pending).some(Boolean);
    },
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
      state.products = [];
      state.lineProducts = {};
      state.limits = {};
      state.version = 0;
      state.checkoutOrder = null;
      state.summary = calculateCart([], []);
      state.lines = [];
      state.coupon = null;
    },
  },
});
export const {
  setCart,
  receiveCart,
  setCartPending,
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
