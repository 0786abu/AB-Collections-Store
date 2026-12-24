import { NextResponse } from 'next/server';
import Catalog from '@/backend/models/Catalog';
import { isAuthenticated } from '@/backend/utils/auth';
import { rateLimit } from '@/backend/utils/rateLimit';
import { sendError } from '@/backend/utils/response';
import { readProductForm } from '@/backend/utils/productRequest';
import { catalogInput, catalogData, catalogFailure } from '@/backend/utils/catalogRequest';
import { uploadCategoryImage, deleteCategoryImages } from '@/backend/utils/categoryImages';
import { getAuthRedis } from '@/backend/config/redis';
import {
  getProductCacheVersion,
  productCachePrefix,
  beginProductWrite,
  finishProductWrite,
} from '@/backend/utils/productCache';
import { lockCategoryWrite, unlockCategoryWrite } from '@/backend/utils/categoryLock';
export const runtime = 'nodejs';
export async function GET() {
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    if (actor.role !== 'admin') return sendError(403, 'Admin access is required.');
    const limited = await rateLimit('admin-catalog-read', actor.userId, 120, 60);
    if (limited) return limited;
    const generation = await getProductCacheVersion();
    const key = productCachePrefix + ':' + generation + ':catalog:admin';
    if (generation) {
      try {
        const cached = await getAuthRedis().get(key);
        if (cached) {
          const data = JSON.parse(cached);
          if (
            Array.isArray(data.categories) &&
            Array.isArray(data.brands) &&
            Array.isArray(data.attributes)
          )
            return NextResponse.json(
              { success: true, ...data },
              { headers: { 'Cache-Control': 'private, no-store' } },
            );
        }
      } catch {
        console.error('Admin catalog cache read failed; using database');
      }
    }
    const items = await Catalog.find().sort({ name: 1 }).limit(1500).lean();
    const data = {
      categories: items.filter((item) => item.type === 'category').map(catalogData),
      brands: items.filter((item) => item.type === 'brand').map(catalogData),
      attributes: items.filter((item) => item.type === 'attribute').map(catalogData),
    };
    if (generation && (await getProductCacheVersion()) === generation) {
      try {
        await getAuthRedis().set(key, JSON.stringify(data), 'EX', 3600);
      } catch {
        console.error('Admin catalog cache write failed');
      }
    }
    return NextResponse.json(
      { success: true, ...data },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (error) {
    return catalogFailure(error);
  }
}
export async function POST(request: Request) {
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
    const body = await readProductForm(request, 6 * 1024 * 1024);
    if (body.response) return body.response;
    const parsed = catalogInput.safeParse(body.data);
    if (!parsed.success) return sendError(400, 'Use a valid catalog type and name.');
    if ([...body.form!.keys()].some((key) => !['data', 'image0'].includes(key)))
      return sendError(400, 'Unexpected upload fields.');
    const data = parsed.data;
    const file = body.form!.get('image0');
    if (data.type === 'category' && !(file instanceof File))
      return sendError(400, 'A category image is required.');
    if (data.type !== 'category' && file) return sendError(400, 'Only categories have images.');
    const item = new Catalog({
      name: data.name,
      type: data.type,
      active: data.active ?? true,
      ...(data.type === 'category' ? { image: { url: 'pending' } } : {}),
    });
    await item.validate();
    await Catalog.init();
    if (file instanceof File) {
      try {
        uploaded = await uploadCategoryImage(file);
        item.image = uploaded;
      } catch {
        return sendError(400, 'Upload a JPG, PNG or WebP image up to 5 MB.');
      }
    }
    token = await beginProductWrite();
    lock = await lockCategoryWrite();
    if (!lock) return sendError(409, 'Catalog is being updated. Please try again.');
    if ((await Catalog.countDocuments({ type: data.type }).maxTimeMS(5000)) >= 500)
      return sendError(409, 'The limit for this catalog type has been reached.');
    await item.save();
    committed = true;
    return NextResponse.json(
      { success: true, message: 'Catalog item created.', item: catalogData(item.toObject()) },
      { status: 201, headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (error) {
    return catalogFailure(error);
  } finally {
    if (lock) await unlockCategoryWrite(lock);
    if (uploaded && !committed) await deleteCategoryImages([uploaded]);
    if (token) await finishProductWrite(token);
  }
}
