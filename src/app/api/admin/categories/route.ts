import { NextResponse } from 'next/server';
import Category from '@/backend/models/Category';
import { isAuthenticated } from '@/backend/utils/auth';
import { rateLimit } from '@/backend/utils/rateLimit';
import { sendError } from '@/backend/utils/response';
import { readProductForm } from '@/backend/utils/productRequest';
import { categoryData, categoryInput, categoryFailure } from '@/backend/utils/categoryRequest';
import { uploadCategoryImage, deleteCategoryImages } from '@/backend/utils/categoryImages';
import { beginProductWrite, finishProductWrite } from '@/backend/utils/productCache';
export const runtime = 'nodejs';
export async function GET() {
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    if (actor.role !== 'admin') return sendError(403, 'Admin access is required.');
    const limited = await rateLimit('admin-categories-read', actor.userId, 120, 60);
    if (limited) return limited;
    const categories = await Category.find({ type: 'category' })
      .sort({ name: 1 })
      .limit(500)
      .lean();
    return NextResponse.json(
      { success: true, categories: categories.map(categoryData) },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (error) {
    return categoryFailure(error);
  }
}
export async function POST(request: Request) {
  let uploaded: { url: string; publicId: string } | null = null;
  let committed = false;
  let writeToken: string | null = null;
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    if (actor.role !== 'admin') return sendError(403, 'Admin access is required.');
    const limited = await rateLimit('admin-categories-write', actor.userId, 30, 900);
    if (limited) return limited;
    const body = await readProductForm(request, 6 * 1024 * 1024);
    if (body.response) return body.response;
    const parsed = categoryInput.safeParse(body.data);
    if (!parsed.success) return sendError(400, 'Use only a category name and image.');
    if ([...body.form!.keys()].some((key) => !['data', 'image0'].includes(key)))
      return sendError(400, 'Upload one category image.');
    const file = body.form!.get('image0');
    if (!(file instanceof File)) return sendError(400, 'A category image is required.');
    await Category.init();
    const category = new Category({ name: parsed.data.name, image: { url: 'pending' } });
    await category.validate();
    if (await Category.exists({ type: 'category', slug: category.slug }))
      return sendError(409, 'A category with this name already exists.');
    if ((await Category.countDocuments({ type: 'category' })) >= 500)
      return sendError(409, 'The category limit has been reached.');
    try {
      uploaded = await uploadCategoryImage(file);
    } catch {
      return sendError(400, 'Upload a JPG, PNG or WebP image up to 5 MB.');
    }
    category.image = uploaded;
    writeToken = await beginProductWrite();
    await category.save();
    committed = true;
    return NextResponse.json(
      { success: true, message: 'Category created.', category: categoryData(category.toObject()) },
      { status: 201, headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (error) {
    return categoryFailure(error);
  } finally {
    if (uploaded && !committed) await deleteCategoryImages([uploaded]);
    if (writeToken) await finishProductWrite(writeToken);
  }
}
