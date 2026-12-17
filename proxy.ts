import { NextRequest, NextResponse } from 'next/server';
import { accountSessionCookieName } from '@/lib/account/config';
import { findActiveSessionUser, hasMembershipPermission, hasSuperAdminRole } from '@/lib/account/repository';

function isChineseLearningPath(pathname: string) {
  return pathname === '/learn-chinese' || pathname.startsWith('/learn-chinese/');
}

function isIndonesianLearningPath(pathname: string) {
  return pathname === '/' || pathname.startsWith('/golden-batch-') || [
    '/driver', '/nanny', '/factory', '/life', '/social', '/patterns', '/module', '/chat',
    '/basic-essentials', '/micro-scenes', '/vocabulary',
  ].some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function redirectToLogin(request: NextRequest) {
  const loginUrl = new URL('/login', request.url);
  loginUrl.searchParams.set('next', `${request.nextUrl.pathname}${request.nextUrl.search}`);
  return NextResponse.redirect(loginUrl, { headers: { 'Cache-Control': 'private, no-store' } });
}

export async function proxy(request: NextRequest) {
  // Mandarin for Work V1 is intentionally public while its market fit is validated.
  // All Chinese-to-Indonesian learner routes keep the existing account gate below.
  if (isChineseLearningPath(request.nextUrl.pathname)) return NextResponse.next();

  const token = request.cookies.get(accountSessionCookieName())?.value;
  if (!token) return redirectToLogin(request);

  try {
    const user = await findActiveSessionUser(token);
    if (!user) return redirectToLogin(request);
    if (user.must_change_password) return NextResponse.redirect(new URL('/change-initial-password', request.url));

    if (await hasSuperAdminRole(user.id)) return NextResponse.next();

    const direction = user.learning_direction;
    const hasLearningAccess = await hasMembershipPermission(user.membership_code, 'learning.access');
    if (!hasLearningAccess || (direction !== 'ZH_TO_ID' && direction !== 'ID_TO_ZH')) {
      return NextResponse.redirect(new URL('/account', request.url));
    }
    if (direction === 'ID_TO_ZH' && isIndonesianLearningPath(request.nextUrl.pathname)) {
      return NextResponse.redirect(new URL('/learn-chinese', request.url));
    }
    return NextResponse.next();
  } catch {
    console.error('[learning-access] Could not verify account access');
    return new NextResponse('学习端暂时无法连接，请稍后刷新。', {
      status: 503,
      headers: { 'Cache-Control': 'private, no-store', 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
}

export const config = {
  matcher: [
    '/', '/about', '/learn-chinese/:path*', '/driver/:path*', '/nanny/:path*', '/factory/:path*', '/life/:path*', '/social/:path*', '/patterns/:path*', '/module/:path*', '/chat/:path*',
    '/basic-essentials/:path*', '/micro-scenes/:path*', '/vocabulary/:path*', '/golden-batch-2/:path*', '/golden-batch-3/:path*', '/golden-batch-4/:path*', '/golden-batch-5/:path*', '/golden-batch-6/:path*',
  ],
};
