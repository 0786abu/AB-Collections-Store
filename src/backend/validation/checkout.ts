import { z } from 'zod';
export const addressInput = z
  .object({
    id: z.string().max(80).optional(),
    label: z.string().trim().min(1).max(40).default('Home'),
    name: z.string().trim().min(2).max(80),
    phone: z.string().trim().min(7).max(25),
    street: z.string().trim().min(3).max(200),
    city: z.string().trim().min(2).max(80),
    province: z.string().trim().min(2).max(80),
    postcode: z.string().trim().max(12).default(''),
    isDefault: z.boolean().default(false),
  })
  .strict();
export const checkoutInput = z
  .object({
    checkoutKey: z.string().uuid(),
    cartVersion: z.number().int().min(0),
    expectedTotal: z.number().int().min(0),
    address: addressInput,
    saveAddress: z.boolean(),
    shipping: z.enum(['standard', 'express', 'collection']),
    payment: z.enum(['Cash on delivery', 'Stripe']),
    agreed: z.literal(true),
  })
  .strict();
export const shippingOptions = {
  standard: { name: 'Standard', price: 250 },
  express: { name: 'Express', price: 450 },
  collection: { name: 'Collection', price: 0 },
};
