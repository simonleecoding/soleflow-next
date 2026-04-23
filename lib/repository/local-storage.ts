import { AppState, Client, GoalCard, Project, Record, Tag, UserProfile } from '@/types';
import { IDataRepository } from './interface';
import { generateRichSeedData } from '@/lib/domain/seeder';

const STORAGE_KEY = 'soleflow_data_v2';

const emptyState = (): AppState => ({
    records: [],
    clients: [],
    goalCards: [],
    projects: [],
    availableTags: [],
    userProfile: { name: '親愛的創業者' },
});

class LocalStorageRepository implements IDataRepository {
    private _getState(): AppState {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            return stored ? JSON.parse(stored) : emptyState();
        } catch (e) {
            console.error('Storage Read Error:', e);
            return emptyState();
        }
    }

    private _saveState(state: AppState): void {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (e) {
            console.error('Storage Write Error:', e);
        }
    }

    async loadData(): Promise<AppState | null> {
        const stored = localStorage.getItem(STORAGE_KEY);
        return stored ? JSON.parse(stored) : null;
    }

    async saveData(data: AppState): Promise<void> {
        this._saveState(data);
    }

    async clearData(): Promise<void> {
        localStorage.removeItem(STORAGE_KEY);
    }

    async createRecord(input: Omit<Record, 'id' | 'createdAt'>): Promise<Record> {
        const record: Record = { ...input, id: crypto.randomUUID(), createdAt: Date.now() };
        const state = this._getState();
        state.records = [record, ...state.records];
        this._saveState(state);
        return record;
    }

    async updateRecord(record: Record): Promise<void> {
        const state = this._getState();
        state.records = state.records.map(r => r.id === record.id ? record : r);
        this._saveState(state);
    }

    async createClient(input: Omit<Client, 'id'>): Promise<Client> {
        const client: Client = { ...input, id: crypto.randomUUID() };
        const state = this._getState();
        state.clients = [...state.clients, client];
        this._saveState(state);
        return client;
    }

    async updateClient(client: Client): Promise<Client> {
        const state = this._getState();
        state.clients = state.clients.map(c => c.id === client.id ? client : c);
        this._saveState(state);
        return client;
    }

    async createProject(input: Omit<Project, 'id' | 'createdAt'>): Promise<Project> {
        const project: Project = { ...input, id: crypto.randomUUID(), createdAt: Date.now() };
        const state = this._getState();
        state.projects = [...state.projects, project];
        this._saveState(state);
        return project;
    }

    async updateProject(project: Project): Promise<Project> {
        const state = this._getState();
        state.projects = state.projects.map(p => p.id === project.id ? project : p);
        this._saveState(state);
        return project;
    }

    async createGoal(input: Omit<GoalCard, 'id' | 'createdAt'>): Promise<GoalCard> {
        const goal: GoalCard = { ...input, id: crypto.randomUUID(), createdAt: Date.now() };
        const state = this._getState();
        state.goalCards = [...state.goalCards, goal];
        this._saveState(state);
        return goal;
    }

    async updateGoal(goal: GoalCard): Promise<GoalCard> {
        const state = this._getState();
        state.goalCards = state.goalCards.map(g => g.id === goal.id ? goal : g);
        this._saveState(state);
        return goal;
    }

    async createTag(input: Omit<Tag, 'id'>): Promise<Tag> {
        const tag: Tag = { ...input, id: crypto.randomUUID() };
        const state = this._getState();
        state.availableTags = [...state.availableTags, tag];
        this._saveState(state);
        return tag;
    }

    async deleteTag(tagId: string): Promise<void> {
        const state = this._getState();
        state.availableTags = state.availableTags.map(t => t.id === tagId ? { ...t, isDeleted: true } : t);
        this._saveState(state);
    }

    async updateUserProfile(profile: UserProfile): Promise<UserProfile> {
        const state = this._getState();
        state.userProfile = profile;
        this._saveState(state);
        return profile;
    }

    async seedDemoData(): Promise<AppState> {
        const seed = generateRichSeedData();
        this._saveState(seed);
        return seed;
    }

    async clearAllUserData(): Promise<void> {
        localStorage.removeItem(STORAGE_KEY);
    }
}

export const repository = new LocalStorageRepository();
