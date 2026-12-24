import { nanoid } from '@reduxjs/toolkit';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/static-request';
import type { AdminThunk } from '../store';
import {
  reviewsStarted,
  reviewsReceived,
  reviewsFailed,
  reviewsFinished,
  type ReviewPage,
} from '@/redux/slices/reviewSlice';
export const GetAdminProductReviews =
  (productId: string, page = 1): AdminThunk =>
  async (dispatch) => {
    const requestId = nanoid();
    dispatch(reviewsStarted({ productId, requestId }));
    try {
      const { data } = await api.get<ReviewPage>(
        '/admin/products/' + encodeURIComponent(productId) + '/reviews',
        {
          params: { page },
        },
      );
      dispatch(reviewsReceived({ productId, requestId, data }));
      return true;
    } catch (error) {
      dispatch(reviewsFailed({ productId, requestId, error: errorMessage(error) }));
      return false;
    } finally {
      dispatch(reviewsFinished({ productId, requestId }));
    }
  };
