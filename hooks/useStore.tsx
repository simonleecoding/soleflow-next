'use client';

import { type FC, type ReactNode, createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { AppState, Client, Record, GoalCard, Tag, Project, TagCategory, UserProfile } from '../types';
import { repository } from '@/lib/repository';
import { generateRichSeedData } from '@/lib/domain/seeder';

const COLORS = {
    GAIN: '#789c8a',
    LOSS: '#fb7185',
    BRAND: '#d68c76',
    NEUTRAL: '#a8a29e',
};

const defaultState: AppState = {
  records: [],
  clients: [],
  goalCards: [],
  projects: [],
  availableTags: [],
  userProfile: { name: '親愛的創業者' }
};

interface StoreContextType extends AppState {
  addRecord: (record: Omit<Record, 'id' | 'createdAt'>) => Promise<void>;
  updateRecord: (record: Record) => Promise<void>;
  deleteRecord: (id: string) => Promise<void>;
  addClient: (client: Omit<Client, 'id'>) => Promise<void>;
  updateClient: (client: Client) => Promise<void>;
  deleteClient: (id: string) => Promise<void>;

  addGoalCard: (goal: Omit<GoalCard, 'id' | 'createdAt' | 'status' | 'isMain'>) => Promise<boolean>;
  updateGoalCard: (goal: GoalCard) => Promise<void>;
  deleteGoalCard: (id: string) => Promise<void>;
  setMainGoal: (id: string) => Promise<void>;
  archiveGoal: (id: string) => Promise<void>;

  addProject: (project: Omit<Project, 'id' | 'createdAt'>) => Promise<void>;
  updateProject: (project: Project) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;

  addTag: (tagName: string, category: TagCategory) => Promise<void>;
  deleteTag: (tagId: string) => Promise<void>;

  updateUserProfile: (profile: Partial<UserProfile>) => Promise<void>;

  exportData: () => void;
  importData: (jsonData: string) => Promise<boolean>;
  resetData: () => Promise<void>;
  loadDemoData: () => Promise<void>;
  getTagColor: (tagName: string) => string;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export const useStore = () => {
  const context = useContext(StoreContext);
  if (context === undefined) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
};

interface StoreProviderProps {
  children: ReactNode;
  initialState?: AppState | null;
}

export const StoreProvider: FC<StoreProviderProps> = ({ children, initialState }) => {
  const [state, setState] = useState<AppState>(initialState ?? defaultState);
  const hasInitial = initialState != null;

  useEffect(() => {
    if (hasInitial) return;
    const init = async () => {
        const parsed = await repository.loadData();
        if (parsed) {
            setState(prev => ({ ...defaultState, ...parsed }));
        } else {
            const seed = generateRichSeedData();
            setState(seed);
            try {
              await repository.saveData(seed);
            } catch {
              // SupabaseRepository doesn't support bulk saveData; seed stays in memory only.
            }
        }
    };
    init();
  }, [hasInitial]);

  const activeRecords = useMemo(() => state.records.filter(r => !r.isDeleted), [state.records]);
  const activeClients = useMemo(() => state.clients.filter(c => !c.isDeleted), [state.clients]);
  const activeProjects = useMemo(() => state.projects.filter(p => !p.isDeleted), [state.projects]);
  const activeGoals = useMemo(() => state.goalCards.filter(g => !g.isDeleted), [state.goalCards]);
  const activeTags = useMemo(() => state.availableTags.filter(t => !t.isDeleted), [state.availableTags]);

  const getTagColor = useCallback((tagName: string) => {
      const tag = state.availableTags.find(t => t.name === tagName);
      if (tag) return tag.color;
      return '#e7e5e4';
  }, [state.availableTags]);

  const addRecord = useCallback(async (input: Omit<Record, 'id' | 'createdAt'>) => {
    const created = await repository.createRecord(input);
    setState(prev => ({ ...prev, records: [created, ...prev.records] }));
  }, []);

  const updateRecord = useCallback(async (record: Record) => {
    await repository.updateRecord(record);
    setState(prev => ({ ...prev, records: prev.records.map(r => r.id === record.id ? record : r) }));
  }, []);

  const deleteRecord = useCallback(async (id: string) => {
    const target = state.records.find(r => r.id === id);
    if (!target) return;
    const updated = { ...target, isDeleted: true };
    await repository.updateRecord(updated);
    setState(prev => ({ ...prev, records: prev.records.map(r => r.id === id ? updated : r) }));
  }, [state.records]);

  const addClient = useCallback(async (input: Omit<Client, 'id'>) => {
    const created = await repository.createClient(input);
    setState(prev => ({ ...prev, clients: [...prev.clients, created] }));
  }, []);

  const updateClient = useCallback(async (client: Client) => {
     await repository.updateClient(client);
     setState(prev => ({ ...prev, clients: prev.clients.map(c => c.id === client.id ? client : c) }));
  }, []);

  const deleteClient = useCallback(async (id: string) => {
    const target = state.clients.find(c => c.id === id);
    if (!target) return;
    const updated = { ...target, isDeleted: true };
    await repository.updateClient(updated);
    setState(prev => ({ ...prev, clients: prev.clients.map(c => c.id === id ? updated : c) }));
  }, [state.clients]);

  const addGoalCard = useCallback(async (input: Omit<GoalCard, 'id' | 'createdAt' | 'status' | 'isMain'>): Promise<boolean> => {
      const active = state.goalCards.filter(g => !g.isDeleted && (g.status === 'ACTIVE' || g.status === 'CONCLUDED'));
      if (active.length >= 5) return false;

      const created = await repository.createGoal({
          ...input,
          status: 'ACTIVE',
          isMain: active.length === 0,
      });
      setState(prev => ({ ...prev, goalCards: [...prev.goalCards, created] }));
      return true;
  }, [state.goalCards]);

  const updateGoalCard = useCallback(async (goal: GoalCard) => {
      await repository.updateGoal(goal);
      setState(prev => ({ ...prev, goalCards: prev.goalCards.map(g => g.id === goal.id ? goal : g) }));
  }, []);

  const deleteGoalCard = useCallback(async (id: string) => {
      const target = state.goalCards.find(g => g.id === id);
      if (!target) return;

      const deleted = { ...target, isDeleted: true, isMain: false };
      await repository.updateGoal(deleted);

      let promotedMain: GoalCard | undefined;
      if (target.isMain) {
          const nextMain = state.goalCards.find(g => g.id !== id && !g.isDeleted && g.status === 'ACTIVE');
          if (nextMain) {
              promotedMain = { ...nextMain, isMain: true };
              await repository.updateGoal(promotedMain);
          }
      }

      setState(prev => ({
          ...prev,
          goalCards: prev.goalCards.map(g => {
              if (g.id === id) return deleted;
              if (promotedMain && g.id === promotedMain.id) return promotedMain;
              return g;
          }),
      }));
  }, [state.goalCards]);

  const setMainGoal = useCallback(async (id: string) => {
      const toUpdate: GoalCard[] = [];
      for (const g of state.goalCards) {
          const isMain = g.id === id;
          if (g.isMain !== isMain) toUpdate.push({ ...g, isMain });
      }
      await Promise.all(toUpdate.map(g => repository.updateGoal(g)));
      setState(prev => ({
          ...prev,
          goalCards: prev.goalCards.map(g => toUpdate.find(u => u.id === g.id) ?? g),
      }));
  }, [state.goalCards]);

  const archiveGoal = useCallback(async (id: string) => {
      const target = state.goalCards.find(g => g.id === id);
      if (!target) return;
      const updated: GoalCard = { ...target, status: 'ARCHIVED', isMain: false };
      await repository.updateGoal(updated);
      setState(prev => ({ ...prev, goalCards: prev.goalCards.map(g => g.id === id ? updated : g) }));
  }, [state.goalCards]);

  const addProject = useCallback(async (input: Omit<Project, 'id' | 'createdAt'>) => {
      const created = await repository.createProject(input);
      setState(prev => ({ ...prev, projects: [...prev.projects, created] }));
  }, []);

  const updateProject = useCallback(async (project: Project) => {
      await repository.updateProject(project);
      setState(prev => ({ ...prev, projects: prev.projects.map(p => p.id === project.id ? project : p) }));
  }, []);

  const deleteProject = useCallback(async (id: string) => {
      const target = state.projects.find(p => p.id === id);
      if (!target) return;
      const updated = { ...target, isDeleted: true };
      await repository.updateProject(updated);
      setState(prev => ({ ...prev, projects: prev.projects.map(p => p.id === id ? updated : p) }));
  }, [state.projects]);

  const addTag = useCallback(async (tagName: string, category: TagCategory) => {
      if (state.availableTags.some(t => t.name === tagName && !t.isDeleted)) return;

      let color = COLORS.NEUTRAL;
      if (category === 'INCOME') color = COLORS.GAIN;
      if (category === 'EXPENSE') color = COLORS.LOSS;

      const created = await repository.createTag({ name: tagName, color, category });
      setState(prev => ({ ...prev, availableTags: [...prev.availableTags, created] }));
  }, [state.availableTags]);

  const deleteTag = useCallback(async (tagId: string) => {
      await repository.deleteTag(tagId);
      setState(prev => ({ ...prev, availableTags: prev.availableTags.map(t => t.id === tagId ? { ...t, isDeleted: true } : t) }));
  }, []);

  const updateUserProfile = useCallback(async (profile: Partial<UserProfile>) => {
      const next = { ...state.userProfile, ...profile };
      const saved = await repository.updateUserProfile(next);
      setState(prev => ({ ...prev, userProfile: saved }));
  }, [state.userProfile]);

  const exportData = useCallback(() => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "soleflow_backup.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  }, [state]);

  const importData = useCallback(async (jsonData: string): Promise<boolean> => {
    let parsed: AppState;
    try {
      parsed = JSON.parse(jsonData);
    } catch {
      return false;
    }
    if (!parsed || !Array.isArray((parsed as AppState).records)) return false;
    try {
      // Persist first so we only mutate UI state after the backend accepts it.
      // SupabaseRepository throws here — callers should use importLegacyStateAction for Supabase.
      await repository.saveData({ ...defaultState, ...parsed });
    } catch {
      return false;
    }
    setState({ ...defaultState, ...parsed });
    return true;
  }, []);

  const resetData = useCallback(async () => {
      await repository.clearAllUserData();
      setState({ ...defaultState });
      window.location.reload();
  }, []);

  const loadDemoData = useCallback(async () => {
      const seed = await repository.seedDemoData();
      setState(seed);
  }, []);

  return (
    <StoreContext.Provider value={{
        ...state,
        records: activeRecords,
        clients: activeClients,
        goalCards: activeGoals,
        projects: activeProjects,
        availableTags: activeTags,
        addRecord, updateRecord, deleteRecord,
        addClient, updateClient, deleteClient,
        addGoalCard, updateGoalCard, deleteGoalCard, setMainGoal, archiveGoal,
        addProject, updateProject, deleteProject,
        addTag, deleteTag, updateUserProfile,
        exportData, importData, resetData, loadDemoData, getTagColor
    }}>
      {children}
    </StoreContext.Provider>
  );
};
