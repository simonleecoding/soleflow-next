import type { AppState } from '@/types';
import { createClient } from '@/lib/supabase/server';
import {
  clientFromRow,
  goalFromRow,
  profileFromRow,
  projectFromRow,
  recordFromRow,
  tagFromRow,
} from './mappers';

const defaultProfile = (): AppState['userProfile'] => ({ name: '親愛的創業者' });

/**
 * Server-side AppState fetch for the initial page render. Returns null when Supabase
 * isn't configured or the caller isn't signed in — callers should fall back to the
 * client-side loader in that case.
 */
export const loadAppStateServer = async (): Promise<AppState | null> => {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return null;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [records, clients, projects, goalCards, availableTags, userProfile] = await Promise.all([
    supabase.from('records').select('*').order('date', { ascending: false }),
    supabase.from('clients').select('*'),
    supabase.from('projects').select('*'),
    supabase.from('goal_cards').select('*'),
    supabase.from('tags').select('*'),
    supabase.from('user_profiles').select('*').eq('user_id', user.id).maybeSingle(),
  ]);

  const firstError =
    records.error ?? clients.error ?? projects.error ?? goalCards.error ??
    availableTags.error ?? userProfile.error;
  if (firstError) throw new Error(firstError.message);

  return {
    records: (records.data ?? []).map(recordFromRow),
    clients: (clients.data ?? []).map(clientFromRow),
    projects: (projects.data ?? []).map(projectFromRow),
    goalCards: (goalCards.data ?? []).map(goalFromRow),
    availableTags: (availableTags.data ?? []).map(tagFromRow),
    userProfile: userProfile.data ? profileFromRow(userProfile.data) : defaultProfile(),
  };
};
