import { NextResponse } from 'next/server';
import { connectDatabase } from '@/backend/config/database';
import { clearSessionCookie, getUserProfile, isAuthenticated } from '@/backend/utils/auth';
import { authFailure, sendError } from '@/backend/utils/response';

export const runtime = 'nodejs';

export async function GET() {
  try {
    await connectDatabase();
    const actor = await isAuthenticated();
    if (!actor) return clearSessionCookie(sendError(401, 'Please sign in again.'));
    const profile = await getUserProfile(actor);
    if (!profile) return clearSessionCookie(sendError(401, 'Please sign in again.'));
    const user = { name: profile.name, email: profile.email, avatar: profile.avatar };
    return NextResponse.json(
      { success: true, user, expiresAt: actor.expiresAt },
      {
        headers: { 'Cache-Control': 'private, no-store' },
      },
    );
  } catch (error) {
    return authFailure('check session', error);
  }
}
