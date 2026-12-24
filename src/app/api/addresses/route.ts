import { NextResponse } from 'next/server';
import { isValidObjectId } from 'mongoose';
import User from '@/backend/models/User';
import { isAuthenticated } from '@/backend/utils/auth';
import { readAuthBody, checkOrigin } from '@/backend/utils/request';
import { sendError } from '@/backend/utils/response';
import { addressInput } from '@/backend/validation/checkout';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    const user = await User.findById(actor.userId);
    return NextResponse.json(
      {
        success: true,
        addresses: user!.addresses.map((a) => ({
          ...a.toObject(),
          id: a._id.toString(),
          _id: undefined,
        })),
      },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch {
    return sendError(503, 'Addresses unavailable.');
  }
}
export async function POST(request: Request) {
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    const body = await readAuthBody(request);
    if (body.response) return body.response;
    const parsed = addressInput.safeParse(body.data);
    if (!parsed.success) return sendError(400, 'Complete the required address fields.');
    const user = await User.findById(actor.userId);
    if (!user) return sendError(404, 'User not found.');
    const data = parsed.data;
    let entry = data.id ? user.addresses.id(data.id) : null;
    if (data.id && !entry) return sendError(404, 'Address not found.');
    if (data.isDefault) user.addresses.forEach((a) => (a.isDefault = false));
    if (entry) entry.set(data);
    else {
      if (user.addresses.length >= 20) return sendError(400, 'Address limit reached.');
      user.addresses.push({ ...data, isDefault: data.isDefault || user.addresses.length === 0 });
    }
    const updated = await User.findOneAndUpdate(
      { _id: user._id, __v: user.__v },
      { $set: { addresses: user.addresses }, $inc: { __v: 1 } },
      { returnDocument: 'after' },
    );
    if (!updated) return sendError(409, 'Addresses changed. Reload.');
    return NextResponse.json(
      {
        success: true,
        addresses: updated.addresses.map((a) => ({
          ...a.toObject(),
          id: a._id.toString(),
          _id: undefined,
        })),
      },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch {
    return sendError(400, 'Address could not be saved.');
  }
}
export async function DELETE(request: Request) {
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    if (!checkOrigin(request)) return sendError(403, 'Invalid origin.');
    const id = new URL(request.url).searchParams.get('id');
    if (!id || !isValidObjectId(id)) return sendError(400, 'Invalid address.');
    const user = await User.findById(actor.userId);
    if (!user) return sendError(404, 'User not found.');
    user.addresses.pull(id);
    if (user.addresses.length && !user.addresses.some((a) => a.isDefault))
      user.addresses[0].isDefault = true;
    const updated = await User.findOneAndUpdate(
      { _id: user._id, __v: user.__v },
      { $set: { addresses: user.addresses }, $inc: { __v: 1 } },
      { returnDocument: 'after' },
    );
    if (!updated) return sendError(409, 'Addresses changed. Reload.');
    return NextResponse.json(
      {
        success: true,
        addresses: updated.addresses.map((a) => ({
          ...a.toObject(),
          id: a._id.toString(),
          _id: undefined,
        })),
      },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch {
    return sendError(503, 'Address deletion failed.');
  }
}
