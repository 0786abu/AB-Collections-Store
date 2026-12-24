import { z } from 'zod';
import type { CategoryRecord } from '../models/Category';
import type { Types } from 'mongoose';
import { sendError } from './response';
export const categoryInput = z
  .object({ name: z.string().trim().min(1).max(60), version: z.number().int().min(0).optional() })
  .strict();
export function categoryData(category: CategoryRecord & { _id: Types.ObjectId; __v: number }) {
  return {
    id: category._id.toString(),
    name: category.name,
    slug: category.slug,
    image: category.image?.url || '',
    version: category.__v,
    active: category.active,
  };
}
export function categoryFailure(error: unknown) {
  if (error && typeof error === 'object' && 'code' in error && error.code === 11000)
    return sendError(409, 'A category with this name or URL already exists.');
  if (error instanceof Error && error.name === 'ValidationError')
    return sendError(400, 'Use a valid category name and image.');
  if (error instanceof Error && error.name === 'VersionError')
    return sendError(409, 'Category changed. Reload before editing.');
  console.error('Category operation failed', {
    type: error instanceof Error ? error.name : 'UnknownError',
  });
  return sendError(503, 'Categories are temporarily unavailable. Please try again.');
}
