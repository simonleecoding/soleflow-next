
export type RecordType = 'INCOME' | 'EXPENSE' | 'WORKTIME' | 'JOURNAL';

export interface Client {
  id: string;
  name: string;
  contactInfo: string;
  note: string;
  lastInteraction?: string;
  status: 'ACTIVE' | 'ARCHIVED'; 
  isDeleted?: boolean; // Soft delete
}

export type TagCategory = 'INCOME' | 'EXPENSE' | 'WORKTIME' | 'JOURNAL';

export interface Tag {
  id: string;
  name: string;
  color: string; 
  category: TagCategory; 
  isDeleted?: boolean;
}

export interface Record {
  id: string;
  type: RecordType;
  amount: number; 
  date: string; 
  category: string; 
  tags?: string[]; 
  projectId?: string; 
  clientId?: string;
  note?: string;
  createdAt: number;
  isDeleted?: boolean;
  duration?: number;
}

export type GoalType = 'REVENUE' | 'COUNT' | 'NET' | 'INCOME'; 
export type GoalStatus = 'ACTIVE' | 'ARCHIVED' | 'COMPLETED' | 'CONCLUDED';

export interface GoalCard {
  id: string;
  title: string;
  type: GoalType;
  targetValue: number;
  startDate: string; 
  endDate: string;   
  status: GoalStatus;
  isMain: boolean;   
  tags?: string[];   
  linkedTag?: string; 
  createdAt: number;
  isDeleted?: boolean;
}

export type ProjectStatus = 'PLANNING' | 'ACTIVE' | 'PAUSED' | 'COMPLETED';

export interface Project {
  id: string;
  name: string;
  description?: string;
  status: ProjectStatus;
  startDate: string;
  endDate?: string; 
  clientId?: string; 
  createdAt: number;
  isDeleted?: boolean;
}

export interface UserProfile {
  name: string;
  avatar?: string; // Base64 string
}

export interface AppState {
  records: Record[];
  clients: Client[];
  goalCards: GoalCard[];
  projects: Project[];
  availableTags: Tag[];
  userProfile: UserProfile;
}
