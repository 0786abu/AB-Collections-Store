import { beginProductWrite, finishProductWrite } from '@/backend/utils/productCache';
import { NextResponse } from 'next/server';
import { isValidObjectId } from 'mongoose';
import Product from '@/backend/models/Product';
import { isAuthenticated } from '@/backend/utils/auth';
import { rateLimit } from '@/backend/utils/rateLimit';
import { sendError } from '@/backend/utils/response';
import { readAuthBody, checkOrigin } from '@/backend/utils/request';
import { productFailure } from '@/backend/utils/productRequest';
import { adminProduct } from '@/backend/products';
import { saveProduct } from '@/backend/utils/saveProduct';
import { deleteProductImages } from '@/backend/utils/productImages';
import { publicationSchema, stockSchema } from '@/backend/validation/product';

export const runtime = 'nodejs';
type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: Context) {
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    if (actor.role !== 'admin') return sendError(403, 'Admin access is required.');
    const { id } = await context.params;
    if (!isValidObjectId(id)) return sendError(400, 'Invalid product ID.');
    const product = await Product.findById(id).lean();
    if (!product) return sendError(404, 'Product not found.');
    return NextResponse.json(
      { success: true, product: adminProduct(product) },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (error) {
    return productFailure(error);
  }
}

export async function PUT(request: Request, context: Context) {
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    if (actor.role !== 'admin') return sendError(403, 'Admin access is required.');
    const { id } = await context.params;
    if (!isValidObjectId(id)) return sendError(400, 'Invalid product ID.');
    const limited = await rateLimit('admin-products-write', actor.userId, 60, 900);
    if (limited) return limited;
    return await saveProduct(request, id);
  } catch (error) {
    return productFailure(error);
  }
}

export async function PATCH(request: Request, context: Context) {
  let writeToken: string | null = null;
  try {
    const actor = await isAuthenticated();

    if (!actor) return sendError(401, 'Please sign in.');

    if (actor.role !== 'admin') return sendError(403, 'Admin access is required.');
    const limited = await rateLimit('admin-products-write', actor.userId, 60, 900);

    if (limited) return limited;
    const { id } = await context.params;

    if (!isValidObjectId(id)) return sendError(400, 'Invalid product ID.');
    const body = await readAuthBody(request);

    if (body.response) return body.response;
    const parsed = publicationSchema.or(stockSchema).safeParse(body.data);

    if (!parsed.success) return sendError(400, 'Invalid publication details.');
    const product = await Product.findById(id);

    if (!product) return sendError(404, 'Product not found.');

    if (parsed.data.version !== product.__v)
      return sendError(409, 'Product changed. Reload before editing again.');

    if ('publication' in parsed.data) product.publication = parsed.data.publication;
    else product.stock = parsed.data.stock;

    writeToken = await beginProductWrite();
    await product.save();

    return NextResponse.json(
      {
        success: true,
        message: 'Product visibility updated.',
        product: adminProduct(product.toObject()),
      },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (error) {
    return productFailure(error);
  } finally {
    if (writeToken) await finishProductWrite(writeToken);
  }
}

export async function DELETE(request: Request, context: Context) {
  let writeToken: string | null = null;
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    if (actor.role !== 'admin') return sendError(403, 'Admin access is required.');
    if (!checkOrigin(request)) return sendError(403, 'Request origin is not allowed.');
    const limited = await rateLimit('admin-products-write', actor.userId, 60, 900);
    if (limited) return limited;
    const { id } = await context.params;
    if (!isValidObjectId(id)) return sendError(400, 'Invalid product ID.');
    const version = Number(new URL(request.url).searchParams.get('version'));
    if (
      !new URL(request.url).searchParams.has('version') ||
      !Number.isSafeInteger(version) ||
      version < 0
    )
      return sendError(400, 'Product version is required.');
    writeToken = await beginProductWrite();
    const product = await Product.findOneAndDelete({ _id: id, __v: version });
    if (!product) return sendError(409, 'Product changed or was removed. Reload the list.');
    await Product.updateMany(
      { partnerProduct: product._id },
      { $set: { partnerProduct: null, partnerEnabled: false }, $inc: { __v: 1 } },
    );
    await deleteProductImages(product.images);
    return NextResponse.json(
      { success: true, message: 'Product deleted.', id },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (error) {
    return productFailure(error);
  } finally {
    if (writeToken) await finishProductWrite(writeToken);
  }
}
