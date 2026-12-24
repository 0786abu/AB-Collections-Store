import bcrypt from 'bcrypt';
import { connectDatabase } from '@/backend/config/database';
import User from '@/backend/models/User';
import { loginSchema } from '@/backend/validation/auth';
import { readAuthBody } from '@/backend/utils/request';
import { clientIp, rateLimit } from '@/backend/utils/rateLimit';
import { sessionResponse } from '@/backend/utils/auth';
import { authFailure, sendError } from '@/backend/utils/response';

export const runtime = 'nodejs';
let dummyHash: Promise<string> | undefined;

export async function POST(request: Request) {
  try {
    const limited = await rateLimit('login-ip', clientIp(request), 20, 900);
    if (limited) return limited;
    const body = await readAuthBody(request);
    if (body.response) return body.response;
    const result = loginSchema.safeParse(body.data);
    if (!result.success) return sendError(400, 'Enter a valid email and password (8–72 bytes).');
    const { email, password } = result.data;
    const emailLimit = await rateLimit('login-email', email, 5, 900);
    if (emailLimit) return emailLimit;

    await connectDatabase();
    const user = await User.findOne({ email }).select('+password +tokenVersion');
    dummyHash ??= bcrypt.hash('unused-account-timing-check', 12);
    const matches = await bcrypt.compare(password, user?.password || (await dummyHash));
    if (!user || !matches || !user.active || !user.emailVerified) {
      return sendError(401, 'Unable to sign in. Check your credentials and verify your email.');
    }
    return await sessionResponse(
      user._id.toString(),
      user.tokenVersion,
      user.role,
      user.profileVersion,
      'Signed in successfully.',
    );
  } catch (error) {
    return authFailure('login', error);
  }
}
