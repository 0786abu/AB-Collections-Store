import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AxiosError } from 'axios';
import { api } from '../src/lib/api';
import { makeStore } from '../src/redux/store';
import { GetProductReviews, AddProductReview } from '../src/redux/actions/reviewActions';
import { reviewsStarted, reviewsReceived } from '../src/redux/slices/reviewSlice';

test('review creation updates visible reviews and totals immediately; failed requests preserve data and release loading', async () => {
  const store = makeStore();
  const adapter = api.defaults.adapter;
  const review = {
    id: 'r1',
    name: 'Buyer',
    rating: 5,
    title: 'Great product',
    message: 'Useful every day.',
    date: '2026-12-01T00:00:00.000Z',
  };
  try {
    api.defaults.adapter = async (config) => ({
      data:
        config.method === 'post'
          ? { review }
          : { reviews: [], total: 0, average: 0, stars: [0, 0, 0, 0, 0], page: 1, pages: 1 },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    });
    await store.dispatch(GetProductReviews('p1'));
    store.dispatch(reviewsStarted({ productId: 'p1', requestId: 'stale' }));
    assert.equal(
      await store.dispatch(
        AddProductReview({
          productId: 'p1',
          rating: 5,
          title: review.title,
          message: review.message,
        }),
      ),
      true,
    );
    store.dispatch(
      reviewsReceived({
        productId: 'p1',
        requestId: 'stale',
        data: { reviews: [], total: 0, average: 0, stars: [0, 0, 0, 0, 0], page: 1, pages: 1 },
      }),
    );
    assert.equal(store.getState().reviews.p1.reviews[0].id, 'r1');
    assert.equal(store.getState().reviews.p1.total, 1);
    assert.equal(store.getState().reviews.p1.average, 5);
    assert.equal(store.getState().reviews.p1.submitting, false);
    api.defaults.adapter = async (config) => {
      throw new AxiosError('Denied', 'ERR_BAD_REQUEST', config, undefined, {
        data: { message: 'You have already reviewed this product.' },
        status: 409,
        statusText: 'Conflict',
        headers: {},
        config,
      });
    };
    assert.equal(
      await store.dispatch(
        AddProductReview({
          productId: 'p1',
          rating: 5,
          title: review.title,
          message: review.message,
        }),
      ),
      false,
    );
    assert.equal(store.getState().reviews.p1.total, 1);
    assert.equal(store.getState().reviews.p1.submitting, false);
    await store.dispatch(GetProductReviews('p1', 2));
    assert.equal(store.getState().reviews.p1.loading, false);
    assert.equal(store.getState().reviews.p1.reviews[0].id, 'r1');
    assert.match(store.getState().reviews.p1.error || '', /already reviewed/);
  } finally {
    api.defaults.adapter = adapter;
  }
});
