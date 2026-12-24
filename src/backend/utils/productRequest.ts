import mongoose from 'mongoose';
import { sendError } from './response';
import { checkOrigin } from './request';

export async function readProductForm(request: Request, maxBytes = 26 * 1024 * 1024) {
  if (!checkOrigin(request)) return { response: sendError(403, 'Request origin is not allowed.') };
  if (!request.headers.get('content-type')?.startsWith('multipart/form-data;'))
    return { response: sendError(415, 'Send product details as multipart form data.') };
  const reader = request.body?.getReader();
  if (!reader) return { response: sendError(400, 'Product details are required.') };
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        return { response: sendError(413, 'Product upload is too large.') };
      }
      chunks.push(value);
    }
    const form = await new Response(Buffer.concat(chunks), {
      headers: { 'content-type': request.headers.get('content-type')! },
    }).formData();
    const data = form.get('data');
    if (typeof data !== 'string' || Buffer.byteLength(data) > 64 * 1024)
      return { response: sendError(400, 'Invalid product details.') };
    for (const [key, value] of form.entries()) {
      if (
        form.getAll(key).length !== 1 ||
        (key !== 'data' && (!/^image[0-4]$/.test(key) || !(value instanceof File)))
      )
        return { response: sendError(400, 'Invalid upload fields.') };
    }
    return { form, data: JSON.parse(data) as unknown };
  } catch {
    return { response: sendError(400, 'Invalid product upload.') };
  } finally {
    reader.releaseLock();
  }
}

export function productFailure(error: unknown) {
  if (error instanceof mongoose.Error.ValidationError)
    return sendError(400, Object.values(error.errors)[0]?.message || 'Invalid product details.');
  if (error instanceof mongoose.Error.VersionError)
    return sendError(409, 'Product changed. Reload it before editing again.');
  if (error && typeof error === 'object' && 'code' in error && error.code === 11000)
    return sendError(409, 'A product with this name/slug or SKU already exists.');
  console.error('Product operation failed', {
    type: error instanceof Error ? error.name : 'UnknownError',
  });
  return sendError(503, 'Products are temporarily unavailable. Please try again.');
}
