import sharp from 'sharp';
import { NextResponse } from 'next/server';
import { connectDatabase } from '@/backend/config/database';
import User from '@/backend/models/User';
import { checkOrigin } from '@/backend/utils/request';
import { getUserProfile, isAuthenticated } from '@/backend/utils/auth';
import { rateLimit } from '@/backend/utils/rateLimit';
import { authFailure, sendError } from '@/backend/utils/response';
import { uploadAvatarImage, deleteAvatarImage } from '@/backend/utils/avatar';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    if (!checkOrigin(request)) return sendError(403, 'Request origin is not allowed.');
    await connectDatabase();
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in again.');
    const limited = await rateLimit('avatar-upload', actor.userId, 5, 86400);
    if (limited) return limited;
    const contentType = request.headers.get('content-type') || '';
    if (!contentType.startsWith('multipart/form-data;'))
      return sendError(415, 'Send a photo using multipart/form-data.');
    const reader = request.body?.getReader();
    if (!reader) return sendError(400, 'Choose a photo.');
    const chunks: Uint8Array[] = [];
    let size = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 2 * 1024 * 1024 + 16384) {
          await reader.cancel();
          return sendError(413, 'Choose an image smaller than 2 MB.');
        }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }
    const form = await new Response(Buffer.concat(chunks), {
      headers: { 'Content-Type': contentType },
    }).formData();
    const file = form.get('avatar');
    if (!(file instanceof File) || file.size === 0 || file.size > 2 * 1024 * 1024)
      return sendError(400, 'Choose an image smaller than 2 MB.');
    let image: Buffer;
    try {
      const source = sharp(Buffer.from(await file.arrayBuffer()), {
        limitInputPixels: 20_000_000,
        animated: false,
      });
      const metadata = await source.metadata();
      if (!['jpeg', 'png', 'webp'].includes(metadata.format || ''))
        return sendError(400, 'Choose a JPG, PNG or WebP image.');
      image = await source
        .rotate()
        .resize(512, 512, { fit: 'cover', withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer();
    } catch {
      return sendError(400, 'This image could not be read. Choose a valid JPG, PNG or WebP.');
    }
    const previous = await User.findOne({
      _id: actor.userId,
      tokenVersion: actor.tokenVersion,
      active: true,
      emailVerified: true,
    }).select('profileVersion +avatarPublicId');
    if (!previous) return sendError(401, 'Please sign in again.');

    const uploaded = await uploadAvatarImage(image, actor.userId);
    let updated;
    try {
      updated = await User.findOneAndUpdate(
        {
          _id: actor.userId,
          tokenVersion: actor.tokenVersion,
          active: true,
          profileVersion: previous.profileVersion,
        },
        {
          $set: { avatar: uploaded.url, avatarPublicId: uploaded.publicId },
          $inc: { profileVersion: 1 },
        },
        { new: true, runValidators: true },
      );
    } catch (error) {
      const saved = await User.exists({
        _id: actor.userId,
        avatarPublicId: uploaded.publicId,
      }).catch(() => true);
      if (!saved) await deleteAvatarImage(uploaded.publicId);
      throw error;
    }
    if (!updated) {
      await deleteAvatarImage(uploaded.publicId);
      return sendError(409, 'Your profile changed. Refresh and try again.');
    }
    if (previous.avatarPublicId) await deleteAvatarImage(previous.avatarPublicId);
    const user = await getUserProfile({ ...actor, profileVersion: updated.profileVersion });
    return NextResponse.json(
      { success: true, message: 'Profile photo updated.', user, expiresAt: actor.expiresAt },
      {
        headers: { 'Cache-Control': 'private, no-store' },
      },
    );
  } catch (error) {
    return authFailure('upload avatar', error);
  }
}
