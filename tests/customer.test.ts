import assert from 'node:assert/strict';
import { test } from 'node:test';
import mongoose from 'mongoose';
import { customerData } from '../src/backend/customers';
import { makeAdminStore } from '../src/redux/admin/store';
import {
  setAdminCustomers,
  setCustomerDetail,
  replaceAdminCustomer,
  removeAdminCustomer,
} from '../src/redux/admin/slices/adminSlice';

test('older customer records without addresses still load without exposing credentials', () => {
  const result = customerData({
    _id: new mongoose.Types.ObjectId(),
    name: 'Existing customer',
    email: 'existing@example.invalid',
    phone: '',
    city: '',
    active: true,
    createdAt: new Date('2026-01-01'),
  });
  assert.deepEqual(result.addresses, []);
  assert.equal(result.name, 'Existing customer');
  assert.equal(result.version, 0);
  assert.equal(result.joinedAt, '2026-01-01T00:00:00.000Z');
  assert.equal('password' in result, false);
  assert.equal('tokenVersion' in result, false);
});

test('customer status updates stay in sync between the list and dedicated detail', () => {
  const store = makeAdminStore();
  const customer = {
    id: 'customer-test',
    name: 'Customer',
    email: 'customer@example.invalid',
    phone: '',
    city: '',
    active: true,
    joinedAt: '2026-01-01T00:00:00.000Z',
    addresses: [],
    version: 0,
  };
  store.dispatch(setAdminCustomers([customer]));
  store.dispatch(
    setCustomerDetail({
      customer,
      orders: [],
      summary: { totalOrders: 0, orderValue: 0 },
      page: 1,
      pages: 0,
    }),
  );
  store.dispatch(replaceAdminCustomer({ ...customer, active: false, version: 1 }));
  assert.equal(store.getState().admin.customers[0].active, false);
  assert.equal(store.getState().admin.customerDetail?.customer.active, false);
  store.dispatch(removeAdminCustomer(customer.id));
  assert.equal(store.getState().admin.customers.length, 0);
  assert.equal(store.getState().admin.customerDetail, null);
});
