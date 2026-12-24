import bcrypt from 'bcrypt';
import { NextResponse } from 'next/server';
import { connectDatabase } from '@/backend/config/database';
import User from '@/backend/models/User';
import { registerSchema } from '@/backend/validation/auth';
import { readAuthBody } from '@/backend/utils/request';
import { clientIp, rateLimit } from '@/backend/utils/rateLimit';
import { createOtp } from '@/backend/utils/otp';
import { queueSignupOtp } from '@/backend/queues/emailQueue';
import { authFailure, sendError } from '@/backend/utils/response';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    const limited = await rateLimit('signup-ip', clientIp(request), 10, 900);
    if (limited) return limited;
    const body = await readAuthBody(request);
    if (body.response) return body.response;
    const result = registerSchema.safeParse(body.data);
    if (!result.success) return sendError(400, result.error.issues[0].message);
    const { name, email, password } = result.data;
    const emailLimit = await rateLimit('otp-send-email', email, 3, 900);
    if (emailLimit) return emailLimit;

    await connectDatabase();
    const existing = await User.findOne({ email }).select('emailVerified active');
    const response = () =>
      NextResponse.json(
        {
          success: true,
          message: 'If registration is available, a verification code will arrive shortly.',
        },
        {
          status: 202,
          headers: { 'Cache-Control': 'private, no-store' },
        },
      );
    if (existing?.emailVerified || existing?.active === false) return response();

    const hashedPassword = await bcrypt.hash(password, 12);
    const otp = await createOtp(email, 'signup');
    let user;
    if (existing) {
      user = await User.findOneAndUpdate(
        { _id: existing._id, emailVerified: false, active: true },
        {
          $set: {
            name,
            displayName: name.split(' ')[0],
            password: hashedPassword,
            signupOtp: otp.challenge,
          },
        },
        { new: true, runValidators: true },
      );
    } else {
      user = await User.create({
        name,
        displayName: name.split(' ')[0],
        email,
        password: hashedPassword,
        signupOtp: otp.challenge,
      });
    }
    if (user)
      await queueSignupOtp(user._id.toString(), otp.challenge.challengeId, otp.encryptedCode);
    return response();
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 11000) {
      return sendError(
        409,
        'A registration request is already in progress. Please sign in or resend your code.',
      );
    }
    return authFailure('register', error);
  }
}
