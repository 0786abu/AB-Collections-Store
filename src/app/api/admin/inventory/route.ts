import { NextResponse } from 'next/server';
import mongoose, { isValidObjectId } from 'mongoose';
import { z } from 'zod';
import Product from '@/backend/models/Product';
import User from '@/backend/models/User';
import StockAdjustment from '@/backend/models/StockAdjustment';
import { isAuthenticated } from '@/backend/utils/auth';
import { readAuthBody } from '@/backend/utils/request';
import { sendError } from '@/backend/utils/response';
import { rateLimit } from '@/backend/utils/rateLimit';
import { beginProductWrite, finishProductWrite } from '@/backend/utils/productCache';
import { adminProduct } from '@/backend/products';

export const runtime = 'nodejs';
export async function GET(request: Request) {
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    if (actor.role !== 'admin') return sendError(403, 'Admin access required.');
    const params = new URL(request.url).searchParams;
    const page = Number(params.get('page') || 1);
    const productId = params.get('productId') || '';
    if (
      !Number.isSafeInteger(page) ||
      page < 1 ||
      page > 10000 ||
      (productId && !isValidObjectId(productId))
    )
      return sendError(400, 'Invalid history page or product.');
    const filter = productId ? { product: productId } : {};
    const [rows, total] = await Promise.all([
      StockAdjustment.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * 10)
        .limit(10)
        .lean(),
      StockAdjustment.countDocuments(filter),
    ]);
    const adjustments = rows.map((row) => ({
      id: row._id.toString(),
      productId: row.product.toString(),
      productName: row.productName,
      beforeStock: row.beforeStock,
      afterStock: row.afterStock,
      delta: row.delta,
      reason: row.reason,
      note: row.note,
      date: row.createdAt.toISOString(),
      by: row.adminName,
    }));
    return NextResponse.json(
      {
        success: true,
        adjustments,
        total,
        page,
        pages: Math.max(1, Math.ceil(total / 10)),
        productId,
      },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch {
    return sendError(503, 'Stock adjustment history could not be loaded.');
  }
}

export async function POST(request: Request) {
  let writeToken: string | null = null;
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    if (actor.role !== 'admin') return sendError(403, 'Admin access required.');
    const body = await readAuthBody(request);
    if (body.response) return body.response;
    const parsed = z
      .object({
        productId: z.string().refine(isValidObjectId),
        version: z.number().int().min(0),
        delta: z
          .number()
          .int()
          .refine((value) => Number.isSafeInteger(value) && value !== 0),
        reason: z.enum(['Restock', 'Stock correction', 'Damage', 'Stock removal']),
        note: z.string().trim().max(300).default(''),
      })
      .strict()
      .safeParse(body.data);
    if (!parsed.success)
      return sendError(
        400,
        'Select a product, a whole quantity, a reason and the current product version.',
      );
    const { productId, version, delta, reason, note } = parsed.data;
    if (
      (reason === 'Restock' && delta < 0) ||
      (['Damage', 'Stock removal'].includes(reason) && delta > 0)
    )
      return sendError(400, 'The quantity does not match the adjustment type.');
    const limited = await rateLimit('admin-products-write', actor.userId, 60, 900);
    if (limited) return limited;
    const admin = await User.findById(actor.userId).select('name').lean();
    if (!admin) return sendError(401, 'Please sign in again.');
    await StockAdjustment.init();
    const session = await mongoose.startSession();
    try {
      writeToken = await beginProductWrite();
      const saved = await session.withTransaction(async () => {
        const product = await Product.findById(productId).session(session);
        if (!product) throw new Error('Product not found.');
        if (product.__v !== version)
          throw new Error('Product changed. Reload products before adjusting stock again.');
        const beforeStock = product.stock;
        const afterStock = beforeStock + delta;
        if (!Number.isSafeInteger(afterStock) || afterStock < 0)
          throw new Error('Stock must remain a non-negative whole number.');
        product.stock = afterStock;
        await product.save({ session });
        const [adjustment] = await StockAdjustment.create(
          [
            {
              product: product._id,
              productName: product.name,
              beforeStock,
              afterStock,
              delta,
              reason,
              note,
              admin: actor.userId,
              adminName: admin.name,
            },
          ],
          { session },
        );
        return {
          product: adminProduct(product.toObject()),
          adjustment: {
            id: adjustment._id.toString(),
            productId,
            productName: adjustment.productName,
            beforeStock,
            afterStock,
            delta,
            reason,
            note,
            date: adjustment.createdAt.toISOString(),
            by: adjustment.adminName,
          },
        };
      });
      return NextResponse.json(
        { success: true, message: 'Stock adjusted and history saved.', ...saved },
        { status: 201, headers: { 'Cache-Control': 'private, no-store' } },
      );
    } finally {
      await session.endSession();
    }
  } catch (error) {
    if (error instanceof Error && error.message === 'Product not found.')
      return sendError(404, error.message);
    if (error instanceof Error && error.message.startsWith('Product changed.'))
      return sendError(409, error.message);
    if (error instanceof Error && error.message.startsWith('Stock must remain'))
      return sendError(400, error.message);
    if (error instanceof mongoose.Error.VersionError)
      return sendError(409, 'Product changed. Reload products before adjusting stock again.');
    return sendError(
      503,
      'Stock adjustment could not be confirmed. Reload stock and history before trying again.',
    );
  } finally {
    if (writeToken) await finishProductWrite(writeToken);
  }
}
