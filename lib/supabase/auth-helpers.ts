import { createClient } from './server';

/**
 * Returns the authed Supabase client + user id, or throws when no session exists.
 * Use inside server actions and server components. RLS still enforces ownership —
 * this helper exists so each action has the user id without duplicating the lookup.
 */
export const requireUser = async () => {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) throw new Error('Not authenticated');
  return { supabase, userId: user.id };
};
