'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/supabase/auth-helpers';
import { recordFromRow, recordToInsert, recordToUpdate } from '@/lib/repository/mappers';
import type { Record } from '@/types';

export const createRecordAction = async (
  input: Omit<Record, 'id' | 'createdAt'>,
): Promise<Record> => {
  const { supabase, userId } = await requireUser();
  const { data, error } = await supabase
    .from('records')
    .insert(recordToInsert(input, userId))
    .select()
    .single();
  if (error || !data) throw new Error(error?.message ?? 'createRecord failed');
  revalidatePath('/', 'layout');
  return recordFromRow(data);
};

export const updateRecordAction = async (record: Record): Promise<void> => {
  const { supabase } = await requireUser();
  const { error } = await supabase
    .from('records')
    .update(recordToUpdate(record))
    .eq('id', record.id);
  if (error) throw new Error(error.message);
  revalidatePath('/', 'layout');
};
