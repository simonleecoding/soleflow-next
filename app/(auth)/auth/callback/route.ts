import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// Reject any `next` that isn't a same-origin path — blocks open-redirect abuse.
const safeNext = (raw: string | null): string => {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return '/';
  return raw;
};

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = safeNext(searchParams.get('next'));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
    return NextResponse.redirect(
      `${origin}/login?error=auth_callback_failed&reason=${encodeURIComponent(error.message)}`,
    );
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
