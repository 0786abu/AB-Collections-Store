import { beginProductWrite, finishProductWrite } from '@/backend/utils/productCache';
import { NextResponse } from 'next/server';
import { isValidObjectId } from 'mongoose';
import Product from '@/backend/models/Product';
import { adminProduct } from '@/backend/products';
import { isAuthenticated } from '@/backend/utils/auth';
import { readAuthBody } from '@/backend/utils/request';
import { rateLimit } from '@/backend/utils/rateLimit';
import { sendError } from '@/backend/utils/response';
import { productFailure } from '@/backend/utils/productRequest';
import { partnerSchema } from '@/backend/validation/product';

export const runtime = 'nodejs';

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let writeToken: string | null = null;
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    if (actor.role !== 'admin') return sendError(403, 'Admin access is required.');
    const limited = await rateLimit('admin-products-write', actor.userId, 60, 900);
    if (limited) return limited;
    const { id } = await params;
    if (!isValidObjectId(id)) return sendError(400, 'Invalid product ID.');
    const body = await readAuthBody(request);
    if (body.response) return body.response;
    const parsed = partnerSchema.safeParse(body.data);
    if (!parsed.success)
      return sendError(400, parsed.error.issues[0]?.message || 'Invalid pairing.');
    const data = parsed.data;
    const product = await Product.findById(id);
    if (!product) return sendError(404, 'Main product not found.');
    if (data.version !== product.__v)
      return sendError(409, 'Product changed. Reload it before saving the pairing.');
    if (data.partnerProduct && product._id.equals(data.partnerProduct))
      return sendError(400, 'Choose two different products.');
    const partner = data.partnerProduct
      ? await Product.findById(data.partnerProduct)
          .select('publication bundleEligible stock')
          .lean()
      : null;
    if (data.partnerProduct && !partner)
      return sendError(
        404,
        'Partner product not found. Clear the selection or choose another product.',
      );
    if (
      data.partnerEnabled &&
      (product.publication !== 'Published' ||
        !product.bundleEligible ||
        product.stock <= 0 ||
        !partner ||
        partner.publication !== 'Published' ||
        !partner.bundleEligible ||
        partner.stock <= 0)
    )
      return sendError(400, 'Both products must be published, bundle eligible and in stock.');
    writeToken = await beginProductWrite();
    product.set({ partnerProduct: data.partnerProduct, partnerEnabled: data.partnerEnabled });
    await product.save();
    return NextResponse.json(
      { success: true, message: 'Pairing saved.', product: adminProduct(product.toObject()) },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (error) {
    return productFailure(error);
  } finally {
    if (writeToken) await finishProductWrite(writeToken);
  }
}
