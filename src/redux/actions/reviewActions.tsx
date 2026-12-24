import { nanoid } from '@reduxjs/toolkit';
import toast from 'react-hot-toast';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/static-request';
import type { AppThunk } from '../store';
import {
  reviewsStarted,
  reviewsReceived,
  reviewsFailed,
  reviewsFinished,
  reviewSubmitting,
  reviewSubmitFailed,
  reviewAdded,
  type ReviewPage,
  type ProductReview,
} from '../slices/reviewSlice';
export const GetProductReviews =
  (productId: string, page = 1): AppThunk<Promise<void>> =>
  async (dispatch) => {
    const requestId = nanoid();
    dispatch(reviewsStarted({ productId, requestId }));
    try {
      const { data } = await api.get<ReviewPage>('/reviews', {
        params: { product: productId, page },
      });
      dispatch(reviewsReceived({ productId, requestId, data }));
    } catch (error) {
      dispatch(reviewsFailed({ productId, requestId, error: errorMessage(error) }));
    } finally {
      dispatch(reviewsFinished({ productId, requestId }));
    }
  };
export const AddProductReview =
  (values: {
    productId: string;
    rating: number;
    title: string;
    message: string;
  }): AppThunk<Promise<boolean>> =>
  async (dispatch, getState) => {
    const productId = values.productId;
    if (getState().reviews[productId]?.submitting) return false;
    dispatch(reviewSubmitting({ productId, value: true }));
    try {
      const { data } = await api.post<{ review: ProductReview }>('/reviews', values);
      dispatch(reviewAdded({ productId, review: data.review }));
      toast.success('Your review has been added.');
      return true;
    } catch (error) {
      const message = errorMessage(error);
      dispatch(reviewSubmitFailed({ productId, error: message }));
      toast.error(message);
      return false;
    } finally {
      dispatch(reviewSubmitting({ productId, value: false }));
    }
  };
