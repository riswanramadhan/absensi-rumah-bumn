import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return supabaseResponse;
  }

  const url = request.nextUrl;

  // Fast-path: skip auth check for public/non-protected paths
  const isAuthPage = url.pathname === '/login' || url.pathname === '/register';
  const isProtectedRoute = url.pathname.startsWith('/dashboard') ||
    url.pathname.startsWith('/absensi') ||
    url.pathname.startsWith('/riwayat') ||
    url.pathname.startsWith('/izin') ||
    url.pathname.startsWith('/profile') ||
    url.pathname.startsWith('/admin');
  const isRootPath = url.pathname === '/';

  // Only create Supabase client if we actually need auth check
  if (!isAuthPage && !isProtectedRoute && !isRootPath) {
    return supabaseResponse;
  }

  const supabase = createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Use getUser() to properly verify the session (getSession is not sufficient for security)
  // but this is the necessary auth check - we just eliminated calling it for non-auth routes
  let user = null;
  try {
    const {
      data: { user: fetchedUser },
    } = await supabase.auth.getUser();
    user = fetchedUser;
  } catch {
    // Treat refresh token errors as unauthenticated to avoid noisy logs.
    user = null;
  }

  // If user is not authenticated and trying to access protected route
  if (!user && isProtectedRoute) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/login';
    return NextResponse.redirect(loginUrl);
  }

  // If user is authenticated and trying to access auth pages
  if (user && isAuthPage) {
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = '/dashboard';
    return NextResponse.redirect(dashboardUrl);
  }

  // If accessing root, redirect to dashboard or login
  if (isRootPath) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = user ? '/dashboard' : '/login';
    return NextResponse.redirect(redirectUrl);
  }

  return supabaseResponse;
}
