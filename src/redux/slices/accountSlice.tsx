import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Address, Order } from '@/types';
const initialState = {
  addresses: [] as Address[],
  orders: [] as Order[],
  loading: false,
  checkoutLoading: false,
  error: null as string | null,
  notifications: { orders: true, offers: false },
};
const accountSlice = createSlice({
  name: 'Account',
  initialState,
  reducers: {
    resetAccount: () => ({ ...initialState }),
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
    upsertOrder: (state, action: PayloadAction<Order>) => {
      const i = state.orders.findIndex((o) => o.id === action.payload.id);
      if (i < 0) state.orders.unshift(action.payload);
      else state.orders[i] = action.payload;
    },
    addOrder: (state, action: PayloadAction<Order>) => {
      state.orders.unshift(action.payload);
    },
    cancelOrder: (state, action: PayloadAction<string>) => {
      const o = state.orders.find((x) => x.id === action.payload);
      if (o && (o.status === 'Order placed' || o.status === 'Confirmed')) o.status = 'Cancelled';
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
    setCheckoutLoading: (state, action: PayloadAction<boolean>) => {
      state.checkoutLoading = action.payload;
    },
    setAccountError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
  },
});
export const {
  resetAccount,
  setAddresses,
  upsertAddress,
  deleteAddress,
  makeDefaultAddress,
  setOrders,
  addOrder,
  upsertOrder,
  cancelOrder,
  setNotifications,
  setAccountLoading,
  setAccountError,
  setCheckoutLoading,
} = accountSlice.actions;
export default accountSlice.reducer;
