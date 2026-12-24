import bcrypt from 'bcrypt';
import { connectDatabase } from '@/backend/config/database';
import User from '@/backend/models/User';
import { registrationVerifySchema } from '@/backend/validation/auth';
import { readAuthBody } from '@/backend/utils/request';
import { clientIp, rateLimit } from '@/backend/utils/rateLimit';
import { otpDigest } from '@/backend/utils/otp';
import { sessionResponse } from '@/backend/utils/auth';
import { authFailure, sendError } from '@/backend/utils/response';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    const limited = await rateLimit('verify-ip', clientIp(request), 20, 900);
    if (limited) return limited;
    const body = await readAuthBody(request);
    if (body.response) return body.response;
    const result = registrationVerifySchema.safeParse(body.data);
    if (!result.success) return sendError(400, 'Enter your email and the 6-digit code.');
    const { email, otp, password } = result.data;
    const emailLimit = await rateLimit('verify-email', email, 10, 900);
    if (emailLimit) return emailLimit;

    await connectDatabase();
    const pending = await User.findOneAndUpdate(
      {
        email,
        emailVerified: false,
        active: true,
        'signupOtp.expiresAt': { $gt: new Date() },
        'signupOtp.attempts': { $lt: 5 },
      },
      { $inc: { 'signupOtp.attempts': 1 } },
      { new: true },
    ).select('+signupOtp +password');
    if (!pending?.signupOtp)
      return sendError(400, 'Invalid or expired code. Please request a new code.');
    if (!(await bcrypt.compare(password, pending.password)))
      return sendError(400, 'Invalid code or password. Please check your registration details.');

    const user = await User.findOneAndUpdate(
      {
        _id: pending._id,
        emailVerified: false,
        active: true,
        password: pending.password,
        'signupOtp.challengeId': pending.signupOtp.challengeId,
        'signupOtp.digest': otpDigest(email, 'signup', pending.signupOtp.challengeId, otp),
        'signupOtp.expiresAt': { $gt: new Date() },
      },
      {
        $set: { emailVerified: true },
        $unset: { signupOtp: 1 },
        $inc: { tokenVersion: 1 },
      },
      { new: true },
    ).select('+tokenVersion');
    if (!user) return sendError(400, 'Invalid or expired code. Please request a new code.');
    return await sessionResponse(
      user._id.toString(),
      user.tokenVersion,
      user.role,
      user.profileVersion,
      'Email verified. Welcome to AB Collections.',
    );
  } catch (error) {
    return authFailure('verify signup code', error);
  }
}
