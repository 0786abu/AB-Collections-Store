import { saveCatalogRename } from '@/backend/utils/saveCatalogRename';
import { NextResponse } from 'next/server';
import { isValidObjectId } from 'mongoose';
import Catalog from '@/backend/models/Catalog';
import Product from '@/backend/models/Product';
import { isAuthenticated } from '@/backend/utils/auth';
import { checkOrigin } from '@/backend/utils/request';
import { rateLimit } from '@/backend/utils/rateLimit';
import { sendError } from '@/backend/utils/response';
import { readProductForm } from '@/backend/utils/productRequest';
import { catalogInput, catalogData, catalogFailure } from '@/backend/utils/catalogRequest';
import { uploadCategoryImage, deleteCategoryImages } from '@/backend/utils/categoryImages';
import { beginProductWrite, finishProductWrite } from '@/backend/utils/productCache';
import { lockCategoryWrite, unlockCategoryWrite } from '@/backend/utils/categoryLock';
export const runtime = 'nodejs';
type Context = { params: Promise<{ id: string }> };
export async function PUT(request: Request, context: Context) {
  let uploaded: { url: string; publicId: string } | null = null;
  let committed = false;
  let token: string | null = null;
  let lock: string | null = null;
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    if (actor.role !== 'admin') return sendError(403, 'Admin access is required.');
    const limited = await rateLimit('admin-catalog-write', actor.userId, 60, 900);
    if (limited) return limited;
    const { id } = await context.params;
    if (!isValidObjectId(id)) return sendError(400, 'Invalid catalog ID.');
    const body = await readProductForm(request, 6 * 1024 * 1024);
    if (body.response) return body.response;
    const parsed = catalogInput.safeParse(body.data);
    if (!parsed.success || parsed.data.version === undefined)
      return sendError(400, 'Name, type and current version are required.');
    if ([...body.form!.keys()].some((key) => !['data', 'image0'].includes(key)))
      return sendError(400, 'Unexpected upload fields.');
    const data = parsed.data;
    const file = body.form!.get('image0');
    if (data.type !== 'category' && file) return sendError(400, 'Only categories have images.');
    const existing = await Catalog.findById(id).lean();
    if (!existing) return sendError(404, 'Catalog item not found.');
    if (existing.type !== data.type) return sendError(400, 'Catalog type cannot be changed.');
    if (existing.__v !== data.version)
      return sendError(409, 'Catalog item changed. Reload before editing.');
    if (file instanceof File) {
      try {
        uploaded = await uploadCategoryImage(file);
      } catch {
        return sendError(400, 'Upload a JPG, PNG or WebP image up to 5 MB.');
      }
    }
    token = await beginProductWrite();
    lock = await lockCategoryWrite();
    if (!lock) return sendError(409, 'Catalog is being updated. Please try again.');
    const item = await Catalog.findById(id).maxTimeMS(5000);
    if (!item || item.__v !== data.version)
      return sendError(409, 'Catalog item changed. Reload before editing.');
    if (
      item.type === 'attribute' &&
      item.name !== data.name &&
      (await Product.exists({ tags: item.name }).maxTimeMS(5000))
    )
      return sendError(409, 'Remove this attribute from linked products before renaming it.');
    const oldName = item.name;
    item.name = data.name;
    item.active = data.active ?? item.active;
    if (uploaded) item.image = uploaded;
    await saveCatalogRename(item, oldName);
    committed = true;
    if (uploaded && existing.image?.publicId)
      await deleteCategoryImages([{ publicId: existing.image.publicId }]);
    return NextResponse.json(
      { success: true, message: 'Catalog item updated.', item: catalogData(item.toObject()) },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (error) {
    return catalogFailure(error);
  } finally {
    if (lock) await unlockCategoryWrite(lock);
    if (uploaded && !committed) await deleteCategoryImages([uploaded]);
    if (token) await finishProductWrite(token);
  }
}
export async function DELETE(request: Request, context: Context) {
  let token: string | null = null;
  let lock: string | null = null;
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    if (actor.role !== 'admin') return sendError(403, 'Admin access is required.');
    if (!checkOrigin(request)) return sendError(403, 'Request origin is not allowed.');
    const limited = await rateLimit('admin-catalog-write', actor.userId, 60, 900);
    if (limited) return limited;
    const { id } = await context.params;
    const params = new URL(request.url).searchParams;
    const version = Number(params.get('version'));
    if (
      !isValidObjectId(id) ||
      !params.has('version') ||
      !Number.isSafeInteger(version) ||
      version < 0
    )
      return sendError(400, 'Valid ID and current version are required.');
    token = await beginProductWrite();
    lock = await lockCategoryWrite();
    if (!lock) return sendError(409, 'Catalog is being updated. Please try again.');
    const item = await Catalog.findById(id).maxTimeMS(5000);
    if (!item || item.__v !== version)
      return sendError(409, 'Catalog item changed or was removed. Reload the list.');
    const usage =
      item.type === 'category'
        ? { category: item.name }
        : item.type === 'brand'
          ? { brand: item.name }
          : { tags: item.name };
    if (await Product.exists(usage).maxTimeMS(5000))
      return sendError(409, 'Move products using this label before deleting it.');
    await Catalog.deleteOne({ _id: id, __v: version }).maxTimeMS(5000);
    if (item.type === 'category' && item.image?.publicId)
      await deleteCategoryImages([{ publicId: item.image.publicId }]);
    return NextResponse.json(
      { success: true, message: 'Catalog item deleted.', id },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (error) {
    return catalogFailure(error);
  } finally {
    if (lock) await unlockCategoryWrite(lock);
    if (token) await finishProductWrite(token);
  }
}
