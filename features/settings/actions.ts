'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/supabase/auth-helpers';
import { profileFromRow, profileToUpdate } from '@/lib/repository/mappers';
import type { UserProfile } from '@/types';

export const updateUserProfileAction = async (profile: UserProfile): Promise<UserProfile> => {
  const { supabase, userId } = await requireUser();
  const { data, error } = await supabase
    .from('user_profiles')
    .update(profileToUpdate(profile))
    .eq('user_id', userId)
    .select()
    .single();
  if (error || !data) throw new Error(error?.message ?? 'updateUserProfile failed');
  revalidatePath('/', 'layout');
  return profileFromRow(data);
};
