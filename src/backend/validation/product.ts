import { z } from 'zod';

export const partnerSchema = z
  .object({
    partnerProduct: z
      .string()
      .regex(/^[a-f\d]{24}$/i)
      .nullable(),
    partnerEnabled: z.boolean(),
    version: z.number().int().nonnegative(),
  })
  .strict()
  .refine((data) => !data.partnerEnabled || !!data.partnerProduct, {
    message: 'Choose a partner before enabling the pairing.',
  });

export const publicationSchema = z
  .object({
    publication: z.enum(['Draft', 'Published', 'Archived']),
    version: z.number().int().nonnegative(),
  })
  .strict();

export const stockSchema = z
  .object({
    stock: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
    version: z.number().int().nonnegative(),
  })
  .strict();

export const productSchema = z
  .object({
    name: z.string().trim().min(1).max(180),
    shortName: z.string().trim().min(1).max(100),
    sku: z.string().trim().min(1).max(80),
    brand: z.string().trim().min(1).max(100),
    category: z.string().trim().min(1).max(100),
    description: z.string().trim().max(10000),
    price: z.number().finite().nonnegative(),
    originalPrice: z.number().finite().nonnegative().optional(),
    stock: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
    lowStock: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
    condition: z.enum(['New', 'Pre-owned']),
    publication: z.enum(['Draft', 'Published', 'Archived']),
    tags: z.array(z.string().trim().min(1).max(50)).max(12),
    specs: z
      .record(
        z
          .string()
          .min(1)
          .max(100)
          .refine(
            (key) => !/[.$]/.test(key) && !['__proto__', 'constructor', 'prototype'].includes(key),
          ),
        z.string().trim().min(1).max(500),
      )
      .refine((specs) => Object.keys(specs).length <= 40),
    images: z.array(z.string().max(2048)).max(5),
    bundleEligible: z.boolean(),
    newArrival: z.boolean(),
    bestSeller: z.boolean(),
    premium: z.boolean(),
    version: z.number().int().nonnegative().optional(),
  })
  .strict()
  .superRefine((data, context) => {
    if (data.originalPrice != null && data.originalPrice < data.price)
      context.addIssue({
        code: 'custom',
        path: ['originalPrice'],
        message: 'Original price must be at least the selling price.',
      });
    if (data.publication === 'Published' && (!data.description || data.images.length !== 5))
      context.addIssue({
        code: 'custom',
        message: 'Published products need a description and five images.',
      });
  });
