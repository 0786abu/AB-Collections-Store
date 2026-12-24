import { createHmac, createHash, randomInt, randomUUID } from 'node:crypto';
import { EncryptJWT, jwtDecrypt } from 'jose';

export type OtpPurpose = 'signup' | 'password-reset';
export const OTP_SECONDS = 600;

function otpSecret() {
  const secret = process.env.OTP_SECRET;
  if (!secret || secret.length < 32)
    throw new Error('OTP_SECRET must contain at least 32 characters');
  return secret;
}

function emailKey() {
  const secret = process.env.EMAIL_JOB_SECRET;
  if (!secret || secret.length < 32)
    throw new Error('EMAIL_JOB_SECRET must contain at least 32 characters');
  return createHash('sha256').update(secret).digest();
}

export function otpDigest(email: string, purpose: OtpPurpose, challengeId: string, otp: string) {
  return createHmac('sha256', otpSecret())
    .update(`${purpose}:${email}:${challengeId}:${otp}`)
    .digest('hex');
}

export async function createOtp(email: string, purpose: OtpPurpose) {
  const otp = randomInt(100000, 1000000).toString();
  const challengeId = randomUUID();
  const encryptedCode = await new EncryptJWT({ otp, challengeId, purpose, email })
    .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
    .setIssuer('ab-email')
    .setAudience('ab-email-worker')
    .setIssuedAt()
    .setExpirationTime(`${OTP_SECONDS}s`)
    .encrypt(emailKey());

  return {
    challenge: {
      digest: otpDigest(email, purpose, challengeId, otp),
      challengeId,
      expiresAt: new Date(Date.now() + OTP_SECONDS * 1000),
      attempts: 0,
    },
    encryptedCode,
  };
}

export async function readEmailCode(encryptedCode: string) {
  const { payload } = await jwtDecrypt(encryptedCode, emailKey(), {
    keyManagementAlgorithms: ['dir'],
    contentEncryptionAlgorithms: ['A256GCM'],
    issuer: 'ab-email',
    audience: 'ab-email-worker',
    requiredClaims: ['exp', 'iat'],
  });
  if (
    typeof payload.otp !== 'string' ||
    !/^\d{6}$/.test(payload.otp) ||
    typeof payload.email !== 'string' ||
    typeof payload.challengeId !== 'string' ||
    !['signup', 'password-reset'].includes(String(payload.purpose))
  )
    throw new Error('Invalid email job');
  return {
    otp: payload.otp,
    email: payload.email,
    challengeId: payload.challengeId,
    purpose: payload.purpose as OtpPurpose,
  };
}
