import { products as catalog } from '@/data/products';
import type { AdminOrder, AdminState } from './types';
import { ORDER_STEPS } from './types';
import { calculateCart } from '@/lib/pricing';
import type { CartLine } from '@/types';
import { slugify } from './utils';

export function createAdminSeed(): AdminState {
  const products = catalog.map((p, i) => ({
    ...structuredClone(p),
    sku: `AB-${p.category.slice(0, 3).toUpperCase()}-${String(i + 1).padStart(4, '0')}`,
    publication: (i > 47 ? 'Draft' : 'Published') as 'Draft' | 'Published',
    createdAt: `2026-10-${String(12 - (i % 10)).padStart(2, '0')}T08:00:00Z`,
    lowStock: 10,
  }));
  const customers = [
    'Ayesha Khan',
    'Hamza Ali',
    'Sara Ahmed',
    'Bilal Hassan',
    'Maryam Ali',
    'Ahmed Khan',
  ].map((name, i) => {
    const city = ['Lahore', 'Karachi', 'Islamabad'][i % 3];
    return {
      id: `customer-${i + 1}`,
      name,
      email: `${name.split(' ')[0].toLowerCase()}@example.com`,
      phone: '+92 3XX XXX XXXX',
      city,
      joinedAt: '2026-10-04T08:00:00Z',
      active: i !== 3,
      addresses: [
        {
          id: `home-${i}`,
          label: 'Home' as const,
          name,
          phone: '+92 3XX XXX XXXX',
          street: 'House 24, Main Street',
          city,
          province: city === 'Karachi' ? 'Sindh' : 'Punjab',
          postcode: '54000',
          isDefault: true,
        },
      ],
    };
  });
  const statuses = [
    'Order placed',
    'Confirmed',
    'Packed',
    'In transit',
    'Delivered',
    'Cancelled',
  ] as const;
  const orders: AdminOrder[] = Array.from({ length: 24 }, (_, i) => {
    const customer = customers[i % customers.length];
    const single = products[(i * 3) % Math.min(products.length, 45)];
    const lines: CartLine[] =
      i % 3 === 0
        ? [
            {
              id: `line-${i}`,
              kind: 'product',
              productId: single.id,
              quantity: 1,
            },
            {
              id: `bundle-${i}`,
              kind: 'bundle',
              productIds: ['p002', 'p006'],
              quantity: 1,
              name: 'The everyday pair',
            },
          ]
        : [
            {
              id: `line-${i}`,
              kind: 'product',
              productId: single.id,
              quantity: (i % 2) + 1,
            },
          ];
    const totals = calculateCart(lines, products, null, 250);
    const status = statuses[(i + Math.floor(i / 6)) % statuses.length];
    const placedAt = `2026-10-${String(12 - (i % 10)).padStart(2, '0')}T${String(4 + (i % 12)).padStart(2, '0')}:32:00Z`;
    const stage = ORDER_STEPS.indexOf(status);
    const bank = i % 2 === 1;
    const snapshot = products
      .filter((p) =>
        lines.some((l) =>
          l.kind === 'bundle' ? l.productIds.includes(p.id) : l.productId === p.id,
        ),
      )
      .map((p) => structuredClone(p));
    return {
      id: `AB-${2730076 - i}`,
      placedAt,
      status,
      lines,
      delivery: 250,
      total: totals.total,
      subtotal: totals.subtotal,
      productSavings: totals.productSavings,
      bundleSavings: totals.bundleSavings,
      couponSavings: 0,
      couponCode: null,
      address: structuredClone(customer.addresses[0]),
      payment: bank ? 'Bank transfer' : 'Cash on delivery',
      tracking: `TCS-AB${2730076 - i}`,
      isSample: true,
      products: snapshot,
      milestones: ORDER_STEPS.map((label, index) => ({
        label,
        date:
          index <= stage
            ? new Date(new Date(placedAt).getTime() + index * 3600000).toISOString()
            : null,
      })),
      customerId: customer.id,
      paymentStatus:
        status === 'Delivered'
          ? 'Paid'
          : bank
            ? i % 4 === 1
              ? 'Paid'
              : 'Awaiting verification'
            : 'Awaiting collection',
      courier: 'TCS',
      deliveryMethod: 'Standard',
      note: '',
      transferReference: bank ? `AB-TRF-${1048 + i}` : '',
      bundleDetails: Object.fromEntries(
        totals.details
          .filter((d) => lines.some((l) => l.id === d.id && l.kind === 'bundle'))
          .map((d) => [
            d.id,
            {
              subtotal: d.subtotal,
              savings: d.bundleSavings,
              percent: d.subtotal ? Math.round((d.bundleSavings / d.subtotal) * 100) : 0,
              total: d.total,
            },
          ]),
      ),
    };
  });
  const names = Array.from(new Set(products.map((p) => p.category)));
  return {
    products,
    customers,
    orders,
    categories: names.map((name) => ({
      id: slugify(name),
      name,
      slug: slugify(name),
      image: products.find((p) => p.category === name)?.images[0] ?? '',
      active: true,
    })),
    brands: Array.from(new Set(products.map((p) => p.brand))).map((name) => ({
      id: slugify(name),
      name,
      active: true,
    })),
    attributes: [
      'USB-C',
      'USB-A',
      'Lightning',
      'Fast charging',
      'Wireless',
      'Retractable cable',
    ].map((name) => ({
      id: slugify(name),
      name,
      slug: slugify(name),
      type: 'attribute' as const,
      active: true,
    })),
    partners: [
      { productId: 'p001', partnerId: 'p002', enabled: true },
      { productId: 'p004', partnerId: 'p009', enabled: true },
    ],
    coupons: [],
    adjustments: [],
    stockHistory: {
      total: 0,
      page: 1,
      pages: 1,
      productId: '',
      requestId: null,
      loading: false,
      error: null,
    },
    delivery: [
      {
        id: 'standard',
        name: 'Standard delivery',
        price: 250,
        enabled: true,
        instructions: '',
      },
      {
        id: 'express',
        name: 'Express delivery',
        price: 450,
        enabled: true,
        instructions: '',
      },
      {
        id: 'collection',
        name: 'Collection',
        price: 0,
        enabled: true,
        instructions: 'Collect from our Lahore store between 10 AM and 6 PM.',
      },
    ],
    paymentMethods: { cod: true, bank: true },
    profile: {
      name: 'AB Collections Admin',
      email: 'admin@example.com',
      phone: '+92 3XX XXX XXXX',
      title: 'Store administrator',
      city: 'Lahore',
      avatar: '',
      notifications: true,
    },
    hydrated: false,
    pending: {},
    error: null,
  };
}
