import { NextResponse } from 'next/server';
import { connectDatabase } from '@/backend/config/database';
import User from '@/backend/models/User';
import { clearSessionCookie, isAuthenticated } from '@/backend/utils/auth';
import { checkOrigin } from '@/backend/utils/request';
import { authFailure, sendError } from '@/backend/utils/response';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    if (!checkOrigin(request)) return sendError(403, 'Request origin is not allowed.');
    await connectDatabase();
    const actor = await isAuthenticated();
    if (actor) {
      await User.updateOne(
        { _id: actor.userId, tokenVersion: actor.tokenVersion },
        { $inc: { tokenVersion: 1 } },
      );
    }
    return clearSessionCookie(
      NextResponse.json(
        { success: true, message: 'Signed out of all devices.' },
        {
          headers: { 'Cache-Control': 'private, no-store' },
        },
      ),
    );
  } catch (error) {
    return authFailure('logout', error);
  }
}
