import { saveCatalogRename } from '@/backend/utils/saveCatalogRename';
import { NextResponse } from 'next/server';
import { isValidObjectId } from 'mongoose';
import { lockCategoryWrite, unlockCategoryWrite } from '@/backend/utils/categoryLock';
import Category from '@/backend/models/Category';
import Product from '@/backend/models/Product';
import { isAuthenticated } from '@/backend/utils/auth';
import { rateLimit } from '@/backend/utils/rateLimit';
import { checkOrigin } from '@/backend/utils/request';
import { sendError } from '@/backend/utils/response';
import { readProductForm } from '@/backend/utils/productRequest';
import { categoryData, categoryInput, categoryFailure } from '@/backend/utils/categoryRequest';
import { uploadCategoryImage, deleteCategoryImages } from '@/backend/utils/categoryImages';
import { beginProductWrite, finishProductWrite } from '@/backend/utils/productCache';
export const runtime = 'nodejs';
type Context = { params: Promise<{ id: string }> };
export async function PUT(request: Request, context: Context) {
  let uploaded: { url: string; publicId: string } | null = null;
  let committed = false;
  let writeToken: string | null = null;
  let categoryLock: string | null = null;
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    if (actor.role !== 'admin') return sendError(403, 'Admin access is required.');
    const limited = await rateLimit('admin-categories-write', actor.userId, 30, 900);
    if (limited) return limited;
    const { id } = await context.params;
    if (!isValidObjectId(id)) return sendError(400, 'Invalid category ID.');
    const body = await readProductForm(request, 6 * 1024 * 1024);
    if (body.response) return body.response;
    const parsed = categoryInput.safeParse(body.data);
    if (!parsed.success || parsed.data.version === undefined)
      return sendError(400, 'Category name and current version are required.');
    if ([...body.form!.keys()].some((key) => !['data', 'image0'].includes(key)))
      return sendError(400, 'Upload one category image.');
    const existing = await Category.findOne({ _id: id, type: 'category' });
    if (!existing) return sendError(404, 'Category not found.');
    if (existing.__v !== parsed.data.version)
      return sendError(409, 'Category changed. Reload before editing.');
    const previousImage = existing.image;
    existing.name = parsed.data.name;
    await existing.validate();
    const file = body.form!.get('image0');
    if (file instanceof File) {
      try {
        uploaded = await uploadCategoryImage(file);
      } catch {
        return sendError(400, 'Upload a JPG, PNG or WebP image up to 5 MB.');
      }
    }
    writeToken = await beginProductWrite();
    categoryLock = await lockCategoryWrite();
    if (!categoryLock) return sendError(409, 'Catalog is being updated. Please try again.');
    const category = await Category.findOne({ _id: id, type: 'category' }).maxTimeMS(5000);
    if (!category || category.__v !== parsed.data.version)
      return sendError(409, 'Category changed. Reload before editing.');
    const oldName = category.name;
    category.name = parsed.data.name;
    if (uploaded) category.image = uploaded;
    await saveCatalogRename(category, oldName);
    const result = categoryData(category.toObject());
    committed = true;
    if (uploaded && previousImage) await deleteCategoryImages([previousImage]);
    return NextResponse.json(
      { success: true, message: 'Category updated.', category: result },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (error) {
    return categoryFailure(error);
  } finally {
    if (categoryLock) await unlockCategoryWrite(categoryLock);
    if (uploaded && !committed) await deleteCategoryImages([uploaded]);
    if (writeToken) await finishProductWrite(writeToken);
  }
}
export async function DELETE(request: Request, context: Context) {
  let categoryLock: string | null = null;
  let writeToken: string | null = null;
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    if (actor.role !== 'admin') return sendError(403, 'Admin access is required.');
    if (!checkOrigin(request)) return sendError(403, 'Request origin is not allowed.');
    const limited = await rateLimit('admin-categories-write', actor.userId, 30, 900);
    if (limited) return limited;
    const { id } = await context.params;
    const query = new URL(request.url).searchParams;
    const version = Number(query.get('version'));
    if (
      !isValidObjectId(id) ||
      !query.has('version') ||
      !Number.isSafeInteger(version) ||
      version < 0
    )
      return sendError(400, 'Valid category ID and version are required.');
    writeToken = await beginProductWrite();
    categoryLock = await lockCategoryWrite();
    if (!categoryLock) return sendError(409, 'Catalog is being updated. Please try again.');
    const category = await Category.findOne({ _id: id, type: 'category' }).maxTimeMS(5000);
    if (!category || category.__v !== version)
      return sendError(409, 'Category changed or was removed. Reload the list.');
    if (await Product.exists({ category: category.name }).maxTimeMS(5000))
      return sendError(
        409,
        'Move this category’s products to another category before deleting it.',
      );
    await Category.deleteOne({ _id: id, __v: version, type: 'category' }).maxTimeMS(5000);
    if (category.image) await deleteCategoryImages([category.image]);
    return NextResponse.json(
      { success: true, message: 'Category deleted.', id },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (error) {
    return categoryFailure(error);
  } finally {
    if (categoryLock) await unlockCategoryWrite(categoryLock);
    if (writeToken) await finishProductWrite(writeToken);
  }
}
