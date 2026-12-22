import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth/jwt';
import { requireAdmin, requireSameOrigin } from '@/lib/auth/require-admin';
import { handleApiError } from '@/lib/utils/api-error';

export default async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  if (pathname.startsWith('/api/admin/') && pathname !== '/api/admin/auth/login') {
    try {
      await requireAdmin(request);
      if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method)) requireSameOrigin(request);
      if (/^\/api\/admin\/solutions\/[^/]+\/(builder|sections)(?:\/|$)/.test(pathname)) {
        return NextResponse.json({error:'The section builder has been retired. Use the HTML import editor.'},{status:410});
      }
      return NextResponse.next();
    } catch (error) { return handleApiError(error); }
  }

  // Protect all /admin routes except /admin/login
  if (pathname.startsWith('/admin')) {
    if (pathname === '/admin/login') {
      // Allow access to login page
      return NextResponse.next();
    }

    // Check for JWT token in cookie
    const token = request.cookies.get('admin_token')?.value;

    if (!token) {
      // Redirect to login if no token present
      return NextResponse.redirect(new URL('/admin/login', request.nextUrl));
    }

    try {
      // Verify token
      await verifyToken(token);
      // Token is valid, allow request to proceed
      return NextResponse.next();
    } catch (error) {
      // Token is invalid or expired, redirect to login
      console.log('[MIDDLEWARE] Token verification failed:', error);
      const response = NextResponse.redirect(new URL('/admin/login', request.nextUrl));
      // Clear the invalid token
      response.cookies.delete('admin_token');
      return response;
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*'],
};
