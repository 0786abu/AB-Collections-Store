import { sendError } from './response';

export function checkOrigin(request: Request) {
  const allowedOrigin = process.env.APP_ORIGIN;
  if (!allowedOrigin) throw new Error('APP_ORIGIN is required');
  const origin = request.headers.get('origin');
  return origin === new URL(allowedOrigin).origin;
}

export async function readAuthBody(request: Request) {
  if (!checkOrigin(request)) return { response: sendError(403, 'Request origin is not allowed.') };
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
    return { response: sendError(415, 'Send an application/json request.') };
  }

  const reader = request.body?.getReader();
  if (!reader) return { response: sendError(400, 'Request body is required.') };
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 16_384) {
        await reader.cancel();
        return { response: sendError(413, 'Request body is too large.') };
      }
      chunks.push(value);
    }
    const data: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    return { data };
  } catch {
    return { response: sendError(400, 'Invalid JSON body.') };
  } finally {
    reader.releaseLock();
  }
}
