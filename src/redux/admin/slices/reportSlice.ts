import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
type Totals = { orders: number; value: number; received: number; pending: number };
export type Report = {
  from: string;
  to: string;
  interval: string;
  stats: Totals;
  methods: (Totals & { method: string; share: number })[];
  series: { label: string; received: number; pending: number }[];
};
const slice = createSlice({
  name: 'report',
  initialState: {
    data: null as Report | null,
    loading: false,
    error: null as string | null,
    request: '',
  },
  reducers: {
    started(s, a: PayloadAction<string>) {
      s.request = a.payload;
      s.loading = true;
      s.error = null;
      s.data = null;
    },
    received(s, a: PayloadAction<{ id: string; data: Report }>) {
      if (s.request === a.payload.id) s.data = a.payload.data;
    },
    failed(s, a: PayloadAction<{ id: string; message: string }>) {
      if (s.request === a.payload.id) s.error = a.payload.message;
    },
    finished(s, a: PayloadAction<string>) {
      if (s.request === a.payload) s.loading = false;
    },
  },
});
export const { started, received, failed, finished } = slice.actions;
export default slice.reducer;
