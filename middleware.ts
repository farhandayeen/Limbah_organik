import { auth } from '@/auth/config';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Define protected routes by role
const protectedRoutes = {
  '/app/member': ['member', 'admin_bumdes', 'super_admin'],
  '/app/admin': ['admin_bumdes', 'super_admin'],
  '/app/super-admin': ['super_admin'],
};

export async function middleware(request: NextRequest) {
  const session = await auth();
  const { pathname } = request.nextUrl;

  // Check if route is protected
  const isProtectedRoute = Object.keys(protectedRoutes).some((route) =>
    pathname.startsWith(route)
  );

  if (!isProtectedRoute) {
    return NextResponse.next();
  }

  // If no session, redirect to login
  if (!session) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(url);
  }

  // Check if user has access to this route
  const route = Object.keys(protectedRoutes).find((r) => pathname.startsWith(r));
  const userRole = (session.user as any)?.role as string | undefined;
  
  if (route && userRole && !protectedRoutes[route as keyof typeof protectedRoutes].includes(userRole)) {
    return NextResponse.redirect(new URL('/unauthorized', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/app/:path*',
  ],
};
