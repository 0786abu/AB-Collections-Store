import { NextResponse } from 'next/server';
import { COOKIE_NAME, verifyToken } from './backend/utils/token';

export async function proxy(request) {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  const claims = token ? await verifyToken(token) : null;
  if (!claims) {
    const login = new URL('/login', request.url);
    login.searchParams.set('next', request.nextUrl.pathname + request.nextUrl.search);
    const response = NextResponse.redirect(login);
    response.headers.set('Cache-Control', 'private, no-store');
    return response;
  }

  if (request.nextUrl.pathname.startsWith('/account') && claims.role === 'admin') {
    return NextResponse.redirect(new URL('/admin', request.url));
  }
  if (request.nextUrl.pathname.startsWith('/admin') && claims.role !== 'admin') {
    return NextResponse.redirect(new URL('/account', request.url));
  }

  const response = NextResponse.next();
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}

export const config = {
  matcher: ['/account/:path*', '/admin/:path*', '/checkout/:path*', '/wishlist/:path*'],
};
