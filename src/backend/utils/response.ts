import { NextResponse } from 'next/server';

export function sendError(status: number, message: string) {
  return NextResponse.json(
    { success: false, message },
    {
      status,
      headers: { 'Cache-Control': 'private, no-store' },
    },
  );
}

export function authFailure(operation: string, error: unknown) {
  const configuration =
    error instanceof Error
      ? [
          'APP_ORIGIN',
          'MONGODB_URI',
          'REDIS_AUTH_URL',
          'REDIS_QUEUE_URL',
          'JWT_SECRET',
          'OTP_SECRET',
          'EMAIL_JOB_SECRET',
        ].find((name) => error.message.startsWith(`${name} `))
      : undefined;
  console.error(`Authentication operation failed: ${operation}`, {
    type: error instanceof Error ? error.name : 'UnknownError',
    ...(configuration ? { configuration } : {}),
  });
  return sendError(503, 'This service is temporarily unavailable. Please try again.');
}
