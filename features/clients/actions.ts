'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/supabase/auth-helpers';
import { clientFromRow, clientToInsert, clientToUpdate } from '@/lib/repository/mappers';
import type { Client } from '@/types';

export const createClientAction = async (input: Omit<Client, 'id'>): Promise<Client> => {
  const { supabase, userId } = await requireUser();
  const { data, error } = await supabase
    .from('clients')
    .insert(clientToInsert(input, userId))
    .select()
    .single();
  if (error || !data) throw new Error(error?.message ?? 'createClient failed');
  revalidatePath('/', 'layout');
  return clientFromRow(data);
};

export const updateClientAction = async (client: Client): Promise<Client> => {
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from('clients')
    .update(clientToUpdate(client))
    .eq('id', client.id)
    .select()
    .single();
  if (error || !data) throw new Error(error?.message ?? 'updateClient failed');
  revalidatePath('/', 'layout');
  return clientFromRow(data);
};
