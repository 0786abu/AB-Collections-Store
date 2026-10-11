import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Address, Order, Review } from '@/types';
const initialState = {
  addresses: [] as Address[],
  orders: [] as Order[],
  wishlist: ['p001', 'p002', 'p005', 'p006', 'p003', 'p004'] as string[],
  reviews: [] as Review[],
  loading: false,
  error: null as string | null,
  notifications: { orders: true, offers: false },
};
const accountSlice = createSlice({
  name: 'Account',
  initialState,
  reducers: {
    setAddresses: (state, action: PayloadAction<Address[]>) => {
      state.addresses = action.payload;
    },
    upsertAddress: (state, action: PayloadAction<Address>) => {
      const a = action.payload;
      if (a.isDefault)
        state.addresses.forEach((x) => {
          x.isDefault = false;
        });
      const i = state.addresses.findIndex((x) => x.id === a.id);
      if (i < 0) state.addresses.push(a);
      else state.addresses[i] = a;
    },
    deleteAddress: (state, action: PayloadAction<string>) => {
      const wasDefault = state.addresses.find((a) => a.id === action.payload)?.isDefault;
      state.addresses = state.addresses.filter((a) => a.id !== action.payload);
      if (wasDefault && state.addresses[0]) state.addresses[0].isDefault = true;
    },
    makeDefaultAddress: (state, action: PayloadAction<string>) => {
      state.addresses.forEach((a) => {
        a.isDefault = a.id === action.payload;
      });
    },
    setOrders: (state, action: PayloadAction<Order[]>) => {
      state.orders = action.payload;
    },
    addOrder: (state, action: PayloadAction<Order>) => {
      state.orders.unshift(action.payload);
    },
    cancelOrder: (state, action: PayloadAction<string>) => {
      const o = state.orders.find((x) => x.id === action.payload);
      if (o && (o.status === 'Order placed' || o.status === 'Confirmed')) o.status = 'Cancelled';
    },
    setWishlist: (state, action: PayloadAction<string[]>) => {
      state.wishlist = [...new Set(action.payload)];
    },
    toggleWishlist: (state, action: PayloadAction<string>) => {
      const id = action.payload;
      state.wishlist = state.wishlist.includes(id)
        ? state.wishlist.filter((x) => x !== id)
        : [id, ...state.wishlist];
    },
    setReviews: (state, action: PayloadAction<Review[]>) => {
      state.reviews = action.payload;
    },
    addReview: (state, action: PayloadAction<Review>) => {
      state.reviews.unshift(action.payload);
    },
    setNotifications: (
      state,
      action: PayloadAction<Partial<typeof initialState.notifications>>,
    ) => {
      state.notifications = { ...state.notifications, ...action.payload };
    },
    setAccountLoading: (state, action: PayloadAction<boolean | undefined>) => {
      state.loading = action.payload ?? true;
    },
    setAccountError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
  },
});
export const {
  setAddresses,
  upsertAddress,
  deleteAddress,
  makeDefaultAddress,
  setOrders,
  addOrder,
  cancelOrder,
  setWishlist,
  toggleWishlist,
  setReviews,
  addReview,
  setNotifications,
  setAccountLoading,
  setAccountError,
} = accountSlice.actions;
export default accountSlice.reducer;
