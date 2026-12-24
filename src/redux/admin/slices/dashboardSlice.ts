import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AdminOrder } from '@/components/admin/lib/types';
export type DashboardData = {
  stats: Record<
    | 'totalOrders'
    | 'activeOrders'
    | 'lowStock'
    | 'wishlistItems'
    | 'totalProducts'
    | 'activeCoupons'
    | 'cartItems'
    | 'paymentsReceived',
    number
  >;
  sales: { day: string; label: string; amount: number; count: number }[];
  orders: AdminOrder[];
  products: { id: string; name: string; images: string[]; price: number }[];
};
const slice = createSlice({
  name: 'dashboard',
  initialState: {
    data: null as DashboardData | null,
    loading: false,
    error: null as string | null,
  },
  reducers: {
    dashboardLoading: (s, a: PayloadAction<boolean>) => {
      s.loading = a.payload;
    },
    dashboardReceived: (s, a: PayloadAction<DashboardData>) => {
      s.data = a.payload;
    },
    dashboardError: (s, a: PayloadAction<string | null>) => {
      s.error = a.payload;
    },
  },
});
export const { dashboardLoading, dashboardReceived, dashboardError } = slice.actions;
export default slice.reducer;
