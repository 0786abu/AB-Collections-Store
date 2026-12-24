import { NextResponse } from 'next/server';
import { connectDatabase } from '@/backend/config/database';
import User from '@/backend/models/User';
import { profileSchema } from '@/backend/validation/auth';
import { readAuthBody } from '@/backend/utils/request';
import { rateLimit } from '@/backend/utils/rateLimit';
import { clearSessionCookie, getUserProfile, isAuthenticated } from '@/backend/utils/auth';
import { authFailure, sendError } from '@/backend/utils/response';

export const runtime = 'nodejs';

export async function GET() {
  try {
    await connectDatabase();
    const actor = await isAuthenticated();
    if (!actor)
      return clearSessionCookie(sendError(401, 'Your session has expired. Please sign in again.'));
    const user = await getUserProfile(actor);
    if (!user) return clearSessionCookie(sendError(401, 'Please sign in again.'));
    return NextResponse.json(
      { success: true, user, expiresAt: actor.expiresAt },
      {
        headers: { 'Cache-Control': 'private, no-store' },
      },
    );
  } catch (error) {
    return authFailure('get profile', error);
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await readAuthBody(request);
    if (body.response) return body.response;
    await connectDatabase();
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in again.');
    const limited = await rateLimit('profile-update', actor.userId, 20, 900);
    if (limited) return limited;
    const result = profileSchema.safeParse(body.data);
    if (!result.success) return sendError(400, result.error.issues[0].message);
    const { name, displayName, phone, city, province } = result.data;
    const updated = await User.findOneAndUpdate(
      { _id: actor.userId, tokenVersion: actor.tokenVersion, active: true },
      {
        $set: { name, displayName, phone, city, province },
        $inc: { profileVersion: 1 },
      },
      { new: true, runValidators: true },
    );
    if (!updated) return sendError(401, 'Please sign in again.');
    const user = await getUserProfile({ ...actor, profileVersion: updated.profileVersion });
    return NextResponse.json(
      { success: true, message: 'Profile saved.', user, expiresAt: actor.expiresAt },
      {
        headers: { 'Cache-Control': 'private, no-store' },
      },
    );
  } catch (error) {
    return authFailure('update profile', error);
  }
}
