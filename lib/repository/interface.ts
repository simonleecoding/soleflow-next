import { AppState, Client, GoalCard, Project, Record, Tag, UserProfile } from '@/types';

/**
 * IDataRepository is the contract every data source must satisfy.
 * Create methods accept entity input without ids/timestamps so implementations
 * (LocalStorage today, REST/Firebase later) own ID and createdAt generation.
 */
export interface IDataRepository {
    loadData(): Promise<AppState | null>;
    saveData(data: AppState): Promise<void>;
    clearData(): Promise<void>;

    createRecord(input: Omit<Record, 'id' | 'createdAt'>): Promise<Record>;
    updateRecord(record: Record): Promise<void>;

    createClient(input: Omit<Client, 'id'>): Promise<Client>;
    updateClient(client: Client): Promise<Client>;

    createProject(input: Omit<Project, 'id' | 'createdAt'>): Promise<Project>;
    updateProject(project: Project): Promise<Project>;

    createGoal(input: Omit<GoalCard, 'id' | 'createdAt'>): Promise<GoalCard>;
    updateGoal(goal: GoalCard): Promise<GoalCard>;

    createTag(input: Omit<Tag, 'id'>): Promise<Tag>;
    deleteTag(tagId: string): Promise<void>;

    updateUserProfile(profile: UserProfile): Promise<UserProfile>;

    /** Wipe existing data then insert the richly-seeded demo set. Returns the new state. */
    seedDemoData(): Promise<AppState>;
    /** Hard-delete all user-scoped entity rows (records, clients, projects, goals, tags). */
    clearAllUserData(): Promise<void>;
}
