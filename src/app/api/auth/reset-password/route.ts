import bcrypt from 'bcrypt';
import { NextResponse } from 'next/server';
import { connectDatabase } from '@/backend/config/database';
import User from '@/backend/models/User';
import { resetPasswordSchema } from '@/backend/validation/auth';
import { readAuthBody } from '@/backend/utils/request';
import { clientIp, rateLimit } from '@/backend/utils/rateLimit';
import { otpDigest } from '@/backend/utils/otp';
import { clearSessionCookie } from '@/backend/utils/auth';
import { authFailure, sendError } from '@/backend/utils/response';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    const limited = await rateLimit('reset-verify-ip', clientIp(request), 20, 900);
    if (limited) return limited;
    const body = await readAuthBody(request);
    if (body.response) return body.response;
    const result = resetPasswordSchema.safeParse(body.data);
    if (!result.success) return sendError(400, result.error.issues[0].message);
    const { email, otp, password } = result.data;
    const emailLimit = await rateLimit('reset-verify-email', email, 10, 900);
    if (emailLimit) return emailLimit;

    await connectDatabase();
    const pending = await User.findOneAndUpdate(
      {
        email,
        emailVerified: true,
        active: true,
        'resetOtp.expiresAt': { $gt: new Date() },
        'resetOtp.attempts': { $lt: 5 },
      },
      { $inc: { 'resetOtp.attempts': 1 } },
      { new: true },
    ).select('+resetOtp');
    if (!pending?.resetOtp)
      return sendError(400, 'Invalid or expired code. Please request a new code.');

    const digest = otpDigest(email, 'password-reset', pending.resetOtp.challengeId, otp);
    if (digest !== pending.resetOtp.digest)
      return sendError(400, 'Invalid or expired code. Please request a new code.');
    const hashedPassword = await bcrypt.hash(password, 12);
    const updated = await User.updateOne(
      {
        _id: pending._id,
        emailVerified: true,
        active: true,
        'resetOtp.challengeId': pending.resetOtp.challengeId,
        'resetOtp.digest': digest,
        'resetOtp.expiresAt': { $gt: new Date() },
      },
      {
        $set: { password: hashedPassword },
        $inc: { tokenVersion: 1 },
        $unset: { resetOtp: 1 },
      },
    );
    if (updated.modifiedCount !== 1)
      return sendError(400, 'Invalid or expired code. Please request a new code.');
    return clearSessionCookie(
      NextResponse.json(
        { success: true, message: 'Password reset. Please sign in again.' },
        {
          headers: { 'Cache-Control': 'private, no-store' },
        },
      ),
    );
  } catch (error) {
    return authFailure('reset password', error);
  }
}
