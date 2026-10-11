import type { Address, Order, UserProfile } from '@/types';
import { products } from './products';
import { calculateCart } from '@/lib/pricing';
export const sampleUser: UserProfile = {
  id: 'sample-user',
  name: 'Ali Raza',
  displayName: 'Ali',
  email: 'ali@example.com',
  phone: '+92 3XX XXX XXXX',
  city: 'Lahore',
  province: 'Punjab',
};
export const sampleAddresses: Address[] = [
  {
    id: 'address-home',
    label: 'Home',
    name: 'Ali Raza',
    phone: '+92 3XX XXX XXXX',
    street: 'House 12, Block A, Sample Street',
    city: 'Lahore',
    province: 'Punjab',
    postcode: '54000',
    isDefault: true,
  },
  {
    id: 'address-work',
    label: 'Work',
    name: 'Ali Raza',
    phone: '+92 3XX XXX XXXX',
    street: 'Suite 4, Example Plaza, Main Road',
    city: 'Karachi',
    province: 'Sindh',
    postcode: '74000',
    isDefault: false,
  },
];
const seeds = [
  {
    id: 'AB-1048',
    date: '2026-10-09T05:14:00Z',
    status: 'In transit' as const,
    lines: [
      {
        id: 'sample-bundle',
        kind: 'bundle' as const,
        productIds: ['p001', 'p002'],
        quantity: 1,
        name: 'Your charging bundle',
      },
      { id: 'sample-cable', kind: 'product' as const, productId: 'p003', quantity: 1 },
    ],
  },
  {
    id: 'AB-1039',
    date: '2026-10-04T07:00:00Z',
    status: 'Delivered' as const,
    lines: [
      { id: 'sample-charger', kind: 'product' as const, productId: 'p005', quantity: 1 },
      { id: 'sample-long-cable', kind: 'product' as const, productId: 'p009', quantity: 1 },
    ],
  },
  {
    id: 'AB-1025',
    date: '2026-09-28T07:00:00Z',
    status: 'Cancelled' as const,
    lines: [{ id: 'sample-case', kind: 'product' as const, productId: 'p006', quantity: 1 }],
  },
];
export const sampleOrders: Order[] = seeds.map((s) => {
  const totals = calculateCart(s.lines, products, null, 250);
  return {
    id: s.id,
    placedAt: s.date,
    status: s.status,
    lines: s.lines,
    delivery: 250,
    total: totals.total,
    subtotal: totals.subtotal,
    productSavings: totals.productSavings,
    bundleSavings: totals.bundleSavings,
    couponSavings: 0,
    couponCode: null,
    address: sampleAddresses[0],
    payment: 'Cash on delivery',
    tracking: `TRK-${s.id}-DEMO`,
    isSample: true,
    products,
    milestones: [
      { label: 'Order placed', date: s.date },
      {
        label: 'Confirmed',
        date:
          s.status === 'Cancelled'
            ? null
            : s.id === 'AB-1048'
              ? '2026-10-09T05:42:00Z'
              : '2026-10-04T08:00:00Z',
      },
      {
        label: 'Packed',
        date:
          s.status === 'Cancelled'
            ? null
            : s.id === 'AB-1048'
              ? '2026-10-10T09:15:00Z'
              : '2026-10-05T05:00:00Z',
      },
      {
        label: 'In transit',
        date:
          s.status === 'Cancelled'
            ? null
            : s.id === 'AB-1048'
              ? '2026-10-11T04:30:00Z'
              : '2026-10-05T08:00:00Z',
      },
      { label: 'Delivered', date: s.status === 'Delivered' ? '2026-10-06T07:00:00Z' : null },
    ],
  };
});
