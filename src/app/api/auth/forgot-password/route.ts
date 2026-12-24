import { NextResponse } from 'next/server';
import { connectDatabase } from '@/backend/config/database';
import User from '@/backend/models/User';
import { emailRequestSchema } from '@/backend/validation/auth';
import { readAuthBody } from '@/backend/utils/request';
import { clientIp, rateLimit } from '@/backend/utils/rateLimit';
import { createOtp } from '@/backend/utils/otp';
import { queuePasswordResetOtp } from '@/backend/queues/emailQueue';
import { authFailure, sendError } from '@/backend/utils/response';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    const limited = await rateLimit('reset-send-ip', clientIp(request), 10, 900);
    if (limited) return limited;
    const body = await readAuthBody(request);
    if (body.response) return body.response;
    const result = emailRequestSchema.safeParse(body.data);
    if (!result.success) return sendError(400, 'Enter a valid email address.');
    const { email } = result.data;
    const emailLimit = await rateLimit('reset-send-email', email, 3, 900);
    if (emailLimit) return emailLimit;

    await connectDatabase();
    const otp = await createOtp(email, 'password-reset');
    const user = await User.findOneAndUpdate(
      { email, emailVerified: true, active: true },
      {
        $set: { resetOtp: otp.challenge },
      },
      { new: true },
    );
    if (user)
      await queuePasswordResetOtp(
        user._id.toString(),
        otp.challenge.challengeId,
        otp.encryptedCode,
      );
    return NextResponse.json(
      {
        success: true,
        message: 'If an eligible account exists, a reset code will arrive shortly.',
      },
      {
        status: 202,
        headers: { 'Cache-Control': 'private, no-store' },
      },
    );
  } catch (error) {
    return authFailure('request password reset', error);
  }
}
