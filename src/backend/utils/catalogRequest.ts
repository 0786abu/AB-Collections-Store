import { z } from 'zod';
import type { Types } from 'mongoose';
import type { CatalogRecord } from '../models/Catalog';
import { sendError } from './response';
export const catalogInput = z
  .object({
    name: z.string().trim().min(1).max(60),
    type: z.enum(['category', 'brand', 'attribute']),
    active: z.boolean().optional(),
    version: z.number().int().nonnegative().optional(),
  })
  .strict();
export function catalogData(item: CatalogRecord & { _id: Types.ObjectId; __v: number }) {
  return {
    id: item._id.toString(),
    name: item.name,
    type: item.type,
    slug: item.slug,
    active: item.active,
    version: item.__v,
    ...(item.type === 'category' ? { image: item.image?.url || '' } : {}),
  };
}
export function catalogFailure(error: unknown) {
  if (error && typeof error === 'object' && 'code' in error && error.code === 11000)
    return sendError(409, 'This name or URL already exists for this catalog type.');
  if (error instanceof Error && error.name === 'ValidationError')
    return sendError(400, 'Use a valid name and a category image when required.');
  if (error instanceof Error && error.name === 'VersionError')
    return sendError(409, 'Catalog item changed. Reload before editing.');
  console.error('Catalog operation failed', {
    type: error instanceof Error ? error.name : 'UnknownError',
  });
  return sendError(503, 'Catalog is temporarily unavailable. Please try again.');
}
