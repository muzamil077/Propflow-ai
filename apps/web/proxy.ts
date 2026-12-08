import { NextResponse, type NextRequest } from 'next/server';

const SESSION_COOKIE = 'pf_session';

/**
 * Cheap edge guard: anyone without a session cookie never reaches a workspace shell.
 * The API still verifies the JWT on every request, and the client layouts enforce
 * platform-admin vs agency-role routing.
 */
export function proxy(request: NextRequest) {
  const session = request.cookies.get(SESSION_COOKIE)?.value;
  if (session) return NextResponse.next();

  const login = new URL('/login', request.url);
  login.searchParams.set('next', `${request.nextUrl.pathname}${request.nextUrl.search}`);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ['/dashboard/:path*', '/admin/:path*', '/buyer/:path*'],
};
