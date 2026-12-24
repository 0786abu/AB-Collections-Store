import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AxiosError, AxiosHeaders } from 'axios';
import { api } from '../src/lib/api';
import { errorMessage } from '../src/lib/static-request';
import { makeStore } from '../src/redux/store';
import { makeAdminStore } from '../src/redux/admin/store';
import {
  LoginUser,
  RegisterUser,
  ResendRegistrationOtp,
  VerifyRegistration,
  RequestPasswordReset,
  ResetPassword,
} from '../src/redux/actions/authActions';
import { SubmitCheckout } from '../src/redux/actions/orderActions';
import { AddProductReview, GetProductReviews } from '../src/redux/actions/reviewActions';
import { GetProducts } from '../src/redux/admin/actions/productActions';

test('429 messages use Retry-After seconds or dates, with a safe fallback and unchanged normal errors', () => {
  const limited = (header?: string | number) =>
    new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, {
      status: 429,
      statusText: 'Too Many Requests',
      data: { message: 'Too many attempts.' },
      headers: header === undefined ? {} : { 'retry-after': header },
      config: { headers: new AxiosHeaders() },
    });
  assert.equal(
    errorMessage(limited('135')),
    'Too many requests. Please try again in 2 minutes 15 seconds.',
  );
  assert.match(errorMessage(limited(3661)), /1 hour 1 minute 1 second/);
  assert.match(errorMessage(limited('86400')), /24 hours/);
  assert.match(errorMessage(limited('0')), /1 second/);
  assert.match(
    errorMessage(limited(new Date(Date.now() + 90000).toUTCString())),
    /1 minute 30 seconds/,
  );
  for (const header of [undefined, 'invalid', '-1', 'Infinity'])
    assert.match(errorMessage(limited(header)), /wait a little/);
  assert.equal(errorMessage(new Error('Other error')), 'Other error');
});

test('rate-limited auth, checkout, reviews and admin requests show wait time and release loading', async () => {
  const previous = api.defaults.adapter;
  const store = makeStore();
  const admin = makeAdminStore();
  const router = { push: () => assert.fail('A rate-limited request must not navigate.') };
  try {
    api.defaults.adapter = async (config) => {
      throw new AxiosError('Rate limited', 'ERR_BAD_REQUEST', config, undefined, {
        data: { message: 'Too many attempts.' },
        status: 429,
        statusText: 'Too Many Requests',
        headers: { 'retry-after': '135' },
        config,
      });
    };
    const attempts = [
      { action: LoginUser('buyer@example.invalid', 'Password123!', router), flag: 'userloading' },
      {
        action: RegisterUser({
          name: 'Buyer',
          email: 'buyer@example.invalid',
          password: 'Password123!',
        }),
        flag: 'registerloading',
      },
      { action: ResendRegistrationOtp('buyer@example.invalid'), flag: 'resendloading' },
      {
        action: VerifyRegistration('buyer@example.invalid', '123456', 'Password123!', router),
        flag: 'verifyloading',
      },
      { action: RequestPasswordReset('buyer@example.invalid'), flag: 'passwordloading' },
      {
        action: ResetPassword('buyer@example.invalid', '123456', 'Password123!', router),
        flag: 'passwordloading',
      },
    ] as const;
    for (const { action, flag } of attempts) {
      assert.equal(await store.dispatch(action), false);
      assert.equal(store.getState().auth[flag], false);
      assert.match(store.getState().auth.error || '', /2 minutes 15 seconds/);
    }
    assert.equal(
      await store.dispatch(
        SubmitCheckout({
          checkoutKey: 'rate-limit-test',
          cartVersion: 0,
          expectedTotal: 1000,
          address: {
            id: '',
            label: 'Home',
            name: 'Buyer',
            phone: '03001234567',
            street: 'Street 1',
            city: 'Lahore',
            province: 'Punjab',
            postcode: '',
            isDefault: false,
          },
          saveAddress: false,
          shipping: 'standard',
          payment: 'Cash on delivery',
          agreed: true,
        }),
      ),
      null,
    );
    assert.equal(store.getState().account.checkoutLoading, false);
    assert.match(store.getState().account.error || '', /2 minutes 15 seconds/);
    assert.equal(
      await store.dispatch(
        AddProductReview({
          productId: 'p1',
          rating: 5,
          title: 'Good',
          message: 'Useful every day.',
        }),
      ),
      false,
    );
    assert.equal(store.getState().reviews.p1.submitting, false);
    assert.match(store.getState().reviews.p1.submitError || '', /2 minutes 15 seconds/);
    await store.dispatch(GetProductReviews('p1'));
    assert.equal(store.getState().reviews.p1.loading, false);
    assert.match(store.getState().reviews.p1.error || '', /2 minutes 15 seconds/);
    assert.equal(await admin.dispatch(GetProducts()), false);
    assert.equal(admin.getState().admin.pending.products, false);
    assert.match(admin.getState().admin.error || '', /2 minutes 15 seconds/);
  } finally {
    api.defaults.adapter = previous;
  }
});
