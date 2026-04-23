'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/supabase/auth-helpers';
import { goalFromRow, goalToInsert, goalToUpdate } from '@/lib/repository/mappers';
import type { GoalCard } from '@/types';

export const createGoalAction = async (
  input: Omit<GoalCard, 'id' | 'createdAt'>,
): Promise<GoalCard> => {
  const { supabase, userId } = await requireUser();
  const { data, error } = await supabase
    .from('goal_cards')
    .insert(goalToInsert(input, userId))
    .select()
    .single();
  if (error || !data) throw new Error(error?.message ?? 'createGoal failed');
  revalidatePath('/', 'layout');
  return goalFromRow(data);
};

export const updateGoalAction = async (goal: GoalCard): Promise<GoalCard> => {
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from('goal_cards')
    .update(goalToUpdate(goal))
    .eq('id', goal.id)
    .select()
    .single();
  if (error || !data) throw new Error(error?.message ?? 'updateGoal failed');
  revalidatePath('/', 'layout');
  return goalFromRow(data);
};
