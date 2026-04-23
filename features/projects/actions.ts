'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/supabase/auth-helpers';
import { projectFromRow, projectToInsert, projectToUpdate } from '@/lib/repository/mappers';
import type { Project } from '@/types';

export const createProjectAction = async (
  input: Omit<Project, 'id' | 'createdAt'>,
): Promise<Project> => {
  const { supabase, userId } = await requireUser();
  const { data, error } = await supabase
    .from('projects')
    .insert(projectToInsert(input, userId))
    .select()
    .single();
  if (error || !data) throw new Error(error?.message ?? 'createProject failed');
  revalidatePath('/', 'layout');
  return projectFromRow(data);
};

export const updateProjectAction = async (project: Project): Promise<Project> => {
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from('projects')
    .update(projectToUpdate(project))
    .eq('id', project.id)
    .select()
    .single();
  if (error || !data) throw new Error(error?.message ?? 'updateProject failed');
  revalidatePath('/', 'layout');
  return projectFromRow(data);
};
