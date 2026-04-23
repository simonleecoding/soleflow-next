import type { NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

export const middleware = (request: NextRequest) => updateSession(request);

export const config = {
  matcher: [
    // Everything except Next internals and static assets.
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};
