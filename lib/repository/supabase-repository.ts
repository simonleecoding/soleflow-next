import type { AppState, Client, GoalCard, Project, Record, Tag, UserProfile } from '@/types';
import type { IDataRepository } from './interface';
import { createClient } from '@/lib/supabase/browser';
import {
  clientFromRow,
  goalFromRow,
  profileFromRow,
  projectFromRow,
  recordFromRow,
  tagFromRow,
} from './mappers';
import { createRecordAction, updateRecordAction } from '@/features/records/actions';
import { createClientAction, updateClientAction } from '@/features/clients/actions';
import { createProjectAction, updateProjectAction } from '@/features/projects/actions';
import { createGoalAction, updateGoalAction } from '@/features/goals/actions';
import { createTagAction, deleteTagAction } from '@/features/tags/actions';
import { updateUserProfileAction } from '@/features/settings/actions';
import { clearAllDataAction, loadDemoDataAction } from '@/features/dashboard/actions';

const NOT_SUPPORTED = (method: string) => () => {
  throw new Error(`SupabaseRepository.${method} is not supported. Use a dedicated server action instead.`);
};

const defaultProfile = (): UserProfile => ({ name: '親愛的創業者' });

export class SupabaseRepository implements IDataRepository {
  async loadData(): Promise<AppState | null> {
    const supabase = createClient();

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
  }

  // Bulk state mutations are deliberately unsupported here — seed / reset / import
  // each get their own purpose-built server action (see M7 / M8).
  saveData = NOT_SUPPORTED('saveData');
  clearData = NOT_SUPPORTED('clearData');

  createRecord(input: Omit<Record, 'id' | 'createdAt'>): Promise<Record> {
    return createRecordAction(input);
  }
  async updateRecord(record: Record): Promise<void> {
    await updateRecordAction(record);
  }

  createClient(input: Omit<Client, 'id'>): Promise<Client> {
    return createClientAction(input);
  }
  updateClient(client: Client): Promise<Client> {
    return updateClientAction(client);
  }

  createProject(input: Omit<Project, 'id' | 'createdAt'>): Promise<Project> {
    return createProjectAction(input);
  }
  updateProject(project: Project): Promise<Project> {
    return updateProjectAction(project);
  }

  createGoal(input: Omit<GoalCard, 'id' | 'createdAt'>): Promise<GoalCard> {
    return createGoalAction(input);
  }
  updateGoal(goal: GoalCard): Promise<GoalCard> {
    return updateGoalAction(goal);
  }

  createTag(input: Omit<Tag, 'id'>): Promise<Tag> {
    return createTagAction(input);
  }
  async deleteTag(tagId: string): Promise<void> {
    await deleteTagAction(tagId);
  }

  updateUserProfile(profile: UserProfile): Promise<UserProfile> {
    return updateUserProfileAction(profile);
  }

  seedDemoData(): Promise<AppState> {
    return loadDemoDataAction();
  }

  async clearAllUserData(): Promise<void> {
    await clearAllDataAction();
  }
}
