'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/supabase/auth-helpers';
import { tagFromRow, tagToInsert } from '@/lib/repository/mappers';
import type { Tag } from '@/types';

export const createTagAction = async (input: Omit<Tag, 'id'>): Promise<Tag> => {
  const { supabase, userId } = await requireUser();
  const { data, error } = await supabase
    .from('tags')
    .insert(tagToInsert(input, userId))
    .select()
    .single();
  if (error || !data) throw new Error(error?.message ?? 'createTag failed');
  revalidatePath('/', 'layout');
  return tagFromRow(data);
};

export const deleteTagAction = async (tagId: string): Promise<void> => {
  const { supabase } = await requireUser();
  const { error } = await supabase
    .from('tags')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', tagId);
  if (error) throw new Error(error.message);
  revalidatePath('/', 'layout');
};
