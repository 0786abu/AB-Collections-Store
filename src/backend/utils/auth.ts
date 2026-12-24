import 'server-only';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import User from '../models/User';
import { connectDatabase } from '../config/database';
import { getAuthRedis, redisPrefix } from '../config/redis';
import { COOKIE_NAME, createToken, TOKEN_SECONDS, verifyToken } from './token';
import type { UserProfile } from '@/types';
import { sendError } from './response';

export async function isAuthenticated() {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  const claims = await verifyToken(token);
  if (!claims) return null;

  await connectDatabase();
  const account = await User.findById(claims.userId)
    .select('role active emailVerified profileVersion +tokenVersion')
    .lean();
  if (
    !account ||
    !account.active ||
    !account.emailVerified ||
    account.tokenVersion !== claims.version
  )
    return null;

  return {
    userId: claims.userId,
    role: account.role,
    tokenVersion: account.tokenVersion,
    profileVersion: account.profileVersion,
    expiresAt: claims.expiresAt,
  };
}

export async function getUserProfile(actor: { userId: string; profileVersion: number }) {
  const key = `${redisPrefix}:profile:${actor.userId}:v${actor.profileVersion}`;
  try {
    const cached = await getAuthRedis().get(key);
    if (cached) return JSON.parse(cached) as UserProfile;
  } catch {
    console.error('Profile cache read unavailable; using database');
  }

  const account = await User.findOne({ _id: actor.userId, active: true, emailVerified: true })
    .select('name displayName email phone city province avatar profileVersion')
    .lean();
  if (!account) return null;
  const user: UserProfile = {
    id: account._id.toString(),
    name: account.name,
    displayName: account.displayName || account.name.split(' ')[0],
    email: account.email,
    phone: account.phone,
    city: account.city,
    province: account.province,
    avatar: account.avatar || undefined,
  };

  try {
    await getAuthRedis().set(
      `${redisPrefix}:profile:${actor.userId}:v${account.profileVersion}`,
      JSON.stringify(user),
      'EX',
      1800,
    );
  } catch {
    console.error('Profile cache write unavailable');
  }
  return user;
}

export async function sessionResponse(
  userId: string,
  tokenVersion: number,
  role: 'user' | 'admin',
  profileVersion: number,
  message: string,
) {
  const session = await createToken(userId, tokenVersion, role);
  const user = await getUserProfile({
    userId,
    profileVersion,
  });
  if (!user) return sendError(401, 'Please sign in again.');
  const response = NextResponse.json(
    { success: true, message, user, expiresAt: session.expiresAt },
    {
      headers: { 'Cache-Control': 'private, no-store' },
    },
  );
  response.cookies.set(COOKIE_NAME, session.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: TOKEN_SECONDS,
    expires: new Date(session.expiresAt),
  });
  return response;
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return response;
}
