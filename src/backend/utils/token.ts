import { SignJWT, jwtVerify } from 'jose';

export const TOKEN_SECONDS = 60 * 60 * 24 * 30;
export const COOKIE_NAME =
  process.env.NODE_ENV === 'production' ? '__Host-ab-session' : 'ab-session';

function jwtKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret || new TextEncoder().encode(secret).length < 32) {
    throw new Error('JWT_SECRET must contain at least 32 bytes');
  }
  return new TextEncoder().encode(secret);
}

export async function createToken(userId: string, tokenVersion: number, role: string) {
  const expiresAt = Math.floor(Date.now() / 1000) + TOKEN_SECONDS;
  const token = await new SignJWT({ version: tokenVersion, role })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(userId)
    .setIssuer('ab-collections')
    .setAudience('ab-collections-web')
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(jwtKey());
  return { token, expiresAt: expiresAt * 1000 };
}

export async function verifyToken(token: string) {
  const key = jwtKey();
  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ['HS256'],
      issuer: 'ab-collections',
      audience: 'ab-collections-web',
      requiredClaims: ['sub', 'exp', 'iat'],
    });
    if (!payload.sub || !/^[a-f\d]{24}$/i.test(payload.sub)) return null;
    if (!Number.isSafeInteger(payload.version) || !['user', 'admin'].includes(String(payload.role)))
      return null;
    return {
      userId: payload.sub,
      version: Number(payload.version),
      role: String(payload.role),
      expiresAt: Number(payload.exp) * 1000,
    };
  } catch {
    return null;
  }
}
