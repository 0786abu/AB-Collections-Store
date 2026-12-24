import bcrypt from 'bcrypt';
import { connectDatabase } from '@/backend/config/database';
import User from '@/backend/models/User';
import { changePasswordSchema } from '@/backend/validation/auth';
import { readAuthBody } from '@/backend/utils/request';
import { rateLimit } from '@/backend/utils/rateLimit';
import { isAuthenticated, sessionResponse } from '@/backend/utils/auth';
import { authFailure, sendError } from '@/backend/utils/response';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    const body = await readAuthBody(request);
    if (body.response) return body.response;
    await connectDatabase();
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in again.');
    const limited = await rateLimit('change-password', actor.userId, 5, 900);
    if (limited) return limited;
    const result = changePasswordSchema.safeParse(body.data);
    if (!result.success) return sendError(400, result.error.issues[0].message);
    const { current, password } = result.data;
    const user = await User.findById(actor.userId).select('+password');
    if (!user || !(await bcrypt.compare(current, user.password)))
      return sendError(400, 'Current password is incorrect.');
    const hashedPassword = await bcrypt.hash(password, 12);
    const updated = await User.findOneAndUpdate(
      {
        _id: actor.userId,
        tokenVersion: actor.tokenVersion,
        password: user.password,
        active: true,
      },
      {
        $set: { password: hashedPassword },
        $inc: { tokenVersion: 1 },
        $unset: { resetOtp: 1 },
      },
      { new: true },
    ).select('+tokenVersion');
    if (!updated) return sendError(401, 'Your session changed. Please sign in again.');
    return await sessionResponse(
      actor.userId,
      updated.tokenVersion,
      updated.role,
      updated.profileVersion,
      'Password changed. Other sessions have been signed out.',
    );
  } catch (error) {
    return authFailure('change password', error);
  }
}
