import { NextResponse } from 'next/server';
import { isValidObjectId } from 'mongoose';
import { z } from 'zod';
import { isAuthenticated } from '@/backend/utils/auth';
import { readAuthBody } from '@/backend/utils/request';
import { sendError } from '@/backend/utils/response';
import { changeOrder } from '@/backend/utils/changeOrder';
import { rateLimit } from '@/backend/utils/rateLimit';
export const runtime = 'nodejs';
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    const limited = await rateLimit('order-cancel', actor.userId, 20, 60);
    if (limited) return limited;
    const { id } = await context.params;
    if (!isValidObjectId(id)) return sendError(400, 'Invalid order.');
    const body = await readAuthBody(request);
    if (body.response) return body.response;
    const parsed = z
      .object({ version: z.number().int().min(0) })
      .strict()
      .safeParse(body.data);
    if (!parsed.success) return sendError(400, 'Order version required.');
    return NextResponse.json(
      {
        success: true,
        order: await changeOrder(id, actor.userId, false, {
          version: parsed.data.version,
          status: 'Cancelled',
        }),
      },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (error) {
    return sendError(
      409,
      error instanceof Error && /Order|order|payment|processed|Paid/.test(error.message)
        ? error.message
        : 'Cancellation could not complete.',
    );
  }
}
