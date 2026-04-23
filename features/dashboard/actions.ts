'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/supabase/auth-helpers';
import { generateRichSeedData } from '@/lib/domain/seeder';
import { loadAppStateServer } from '@/lib/repository/server-fetch';
import type { AppState } from '@/types';

type AuthedSupabase = Awaited<ReturnType<typeof requireUser>>['supabase'];

/**
 * Hard-deletes every user-scoped row (records, clients, projects, goals, tags).
 * Order matters only to avoid FK chatter; RLS enforces ownership server-side.
 */
const wipeUserData = async (supabase: AuthedSupabase, userId: string) => {
  const steps = [
    supabase.from('records').delete().eq('user_id', userId),
    supabase.from('projects').delete().eq('user_id', userId),
    supabase.from('clients').delete().eq('user_id', userId),
    supabase.from('goal_cards').delete().eq('user_id', userId),
    supabase.from('tags').delete().eq('user_id', userId),
  ];
  for (const step of steps) {
    const { error } = await step;
    if (error) throw new Error(`wipeUserData: ${error.message}`);
  }
};

export const clearAllDataAction = async (): Promise<void> => {
  const { supabase, userId } = await requireUser();
  await wipeUserData(supabase, userId);
  revalidatePath('/', 'layout');
};

const insertUserState = async (
  supabase: AuthedSupabase,
  userId: string,
  source: AppState,
): Promise<void> => {
  const tagRows = source.availableTags.map(t => ({
    user_id: userId,
    name: t.name,
    color: t.color,
    category: t.category,
  }));
  if (tagRows.length) {
    const { error } = await supabase.from('tags').insert(tagRows);
    if (error) throw new Error(`seed tags: ${error.message}`);
  }

  const clientRows = source.clients.map(c => ({
    id: c.id,
    user_id: userId,
    name: c.name,
    contact_info: c.contactInfo,
    note: c.note,
    last_interaction: c.lastInteraction ?? null,
    status: c.status,
  }));
  if (clientRows.length) {
    const { error } = await supabase.from('clients').insert(clientRows);
    if (error) throw new Error(`seed clients: ${error.message}`);
  }

  const projectRows = source.projects.map(p => ({
    id: p.id,
    user_id: userId,
    name: p.name,
    description: p.description ?? null,
    status: p.status,
    start_date: p.startDate,
    end_date: p.endDate || null,
    client_id: p.clientId ?? null,
  }));
  if (projectRows.length) {
    const { error } = await supabase.from('projects').insert(projectRows);
    if (error) throw new Error(`seed projects: ${error.message}`);
  }

  const goalRows = source.goalCards.map(g => ({
    id: g.id,
    user_id: userId,
    title: g.title,
    type: g.type,
    target_value: g.targetValue,
    start_date: g.startDate,
    end_date: g.endDate,
    status: g.status,
    is_main: g.isMain,
    tags: g.tags ?? [],
    linked_tag: g.linkedTag ?? null,
  }));
  if (goalRows.length) {
    const { error } = await supabase.from('goal_cards').insert(goalRows);
    if (error) throw new Error(`seed goals: ${error.message}`);
  }

  const recordRows = source.records.map(r => ({
    id: r.id,
    user_id: userId,
    type: r.type,
    amount: r.amount,
    date: r.date,
    category: r.category,
    tags: r.tags ?? [],
    project_id: r.projectId ?? null,
    client_id: r.clientId ?? null,
    note: r.note ?? null,
    duration: r.duration ?? null,
  }));
  if (recordRows.length) {
    const { error } = await supabase.from('records').insert(recordRows);
    if (error) throw new Error(`seed records: ${error.message}`);
  }
};

export const loadDemoDataAction = async (): Promise<AppState> => {
  const { supabase, userId } = await requireUser();
  await wipeUserData(supabase, userId);
  await insertUserState(supabase, userId, generateRichSeedData());

  revalidatePath('/', 'layout');

  const fresh = await loadAppStateServer();
  if (!fresh) throw new Error('loadDemoData: failed to reload state after seeding');
  return fresh;
};

export const importLegacyStateAction = async (state: AppState): Promise<AppState> => {
  const { supabase, userId } = await requireUser();
  await wipeUserData(supabase, userId);
  await insertUserState(supabase, userId, state);

  if (state.userProfile?.name) {
    const { error } = await supabase
      .from('user_profiles')
      .update({ name: state.userProfile.name, avatar_url: state.userProfile.avatar ?? null })
      .eq('user_id', userId);
    if (error) throw new Error(`import profile: ${error.message}`);
  }

  revalidatePath('/', 'layout');

  const fresh = await loadAppStateServer();
  if (!fresh) throw new Error('import: failed to reload state');
  return fresh;
};
