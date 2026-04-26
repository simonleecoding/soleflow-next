import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import type { Database } from './database.types';

const PUBLIC_PREFIXES = ['/login', '/auth'];

const isPublicPath = (pathname: string) =>
  PUBLIC_PREFIXES.some(prefix => pathname === prefix || pathname.startsWith(prefix + '/'));

export const updateSession = async (request: NextRequest) => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Transitional: while the Supabase project isn't configured yet, pass through.
  // Once env is set, auth activates automatically.
  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.next({ request });
  }

  const pathname = request.nextUrl.pathname;

  // Fast path: no Supabase auth cookie at all → we know the user is anonymous.
  // Skip the getUser() HTTPS round-trip (100–500ms) and redirect straight to /login.
  // @supabase/ssr chunks the session cookie into `…-auth-token.<n>` when it exceeds
  // ~3KB (common with Google OAuth's bulky session), so match both shapes.
  const hasAuthCookie = request.cookies
    .getAll()
    .some(c => c.name.startsWith('sb-') && /-auth-token(\.\d+)?$/.test(c.name));
  if (!hasAuthCookie) {
    if (isPublicPath(pathname)) return NextResponse.next({ request });
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.searchParams.set('next', pathname + request.nextUrl.search);
    return NextResponse.redirect(url);
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    supabaseUrl,
    supabaseKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // IMPORTANT: getUser() must run to refresh the cookies; don't rely on getSession() here.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && !isPublicPath(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.searchParams.set('next', pathname + request.nextUrl.search);
    return NextResponse.redirect(url);
  }

  return response;
};
