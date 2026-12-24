import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
export type ProductReview = {
  id: string;
  name: string;
  rating: number;
  title: string;
  message: string;
  date: string;
};
export type ReviewPage = {
  reviews: ProductReview[];
  total: number;
  average: number;
  stars: number[];
  page: number;
  pages: number;
};
export type ReviewState = ReviewPage & {
  loading: boolean;
  loaded: boolean;
  submitting: boolean;
  error: string | null;
  submitError: string | null;
  requestId: string | null;
};
export const emptyReviews: ReviewState = {
  reviews: [],
  total: 0,
  average: 0,
  stars: [0, 0, 0, 0, 0],
  page: 1,
  pages: 1,
  loading: false,
  loaded: false,
  submitting: false,
  error: null,
  submitError: null,
  requestId: null,
};
const reviewSlice = createSlice({
  name: 'reviews',
  initialState: {} as Record<string, ReviewState>,
  reducers: {
    reviewsStarted: (
      state,
      { payload }: PayloadAction<{ productId: string; requestId: string }>,
    ) => {
      state[payload.productId] ??= { ...emptyReviews };
      Object.assign(state[payload.productId], {
        loading: true,
        error: null,
        requestId: payload.requestId,
      });
    },
    reviewsReceived: (
      state,
      { payload }: PayloadAction<{ productId: string; requestId: string; data: ReviewPage }>,
    ) => {
      const entry = state[payload.productId];
      if (entry?.requestId === payload.requestId)
        Object.assign(entry, payload.data, { loaded: true });
    },
    reviewsFailed: (
      state,
      { payload }: PayloadAction<{ productId: string; requestId: string; error: string }>,
    ) => {
      if (state[payload.productId]?.requestId === payload.requestId)
        state[payload.productId].error = payload.error;
    },
    reviewsFinished: (
      state,
      { payload }: PayloadAction<{ productId: string; requestId: string }>,
    ) => {
      if (state[payload.productId]?.requestId === payload.requestId)
        state[payload.productId].loading = false;
    },
    reviewSubmitting: (
      state,
      { payload }: PayloadAction<{ productId: string; value: boolean }>,
    ) => {
      state[payload.productId] ??= { ...emptyReviews };
      state[payload.productId].submitting = payload.value;
      if (payload.value) state[payload.productId].submitError = null;
    },
    reviewSubmitFailed: (
      state,
      { payload }: PayloadAction<{ productId: string; error: string }>,
    ) => {
      state[payload.productId].submitError = payload.error;
    },
    reviewAdded: (
      state,
      { payload }: PayloadAction<{ productId: string; review: ProductReview }>,
    ) => {
      const entry = state[payload.productId];
      if (entry.reviews.some((review) => review.id === payload.review.id)) return;
      entry.average = (entry.average * entry.total + payload.review.rating) / (entry.total + 1);
      entry.total += 1;
      entry.stars[payload.review.rating - 1] += 1;
      entry.reviews = [payload.review, ...(entry.page === 1 ? entry.reviews : [])].slice(0, 6);
      entry.page = 1;
      entry.pages = Math.max(1, Math.ceil(entry.total / 6));
      entry.loaded = true;
      entry.loading = false;
      entry.requestId = null;
      entry.error = null;
    },
  },
});
export const {
  reviewsStarted,
  reviewsReceived,
  reviewsFailed,
  reviewsFinished,
  reviewSubmitting,
  reviewSubmitFailed,
  reviewAdded,
} = reviewSlice.actions;
export default reviewSlice.reducer;
