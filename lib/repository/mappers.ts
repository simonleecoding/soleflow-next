/**
 * Bidirectional mapping between the TS domain types (camelCase, `isDeleted` boolean,
 * `createdAt` epoch ms) and the Supabase row shapes (snake_case, `deleted_at` timestamp,
 * `created_at` ISO string).
 *
 * Kept centralized so feature code never touches snake_case column names directly.
 */

import type {
  Client, GoalCard, GoalStatus, GoalType, Project, ProjectStatus,
  Record, RecordType, Tag, TagCategory, UserProfile,
} from '@/types';
import type { Tables, TablesInsert, TablesUpdate } from '@/lib/supabase/database.types';

const msFromIso = (iso: string | null | undefined): number =>
  iso ? new Date(iso).getTime() : 0;

// ===== records =====

export const recordFromRow = (r: Tables<'records'>): Record => ({
  id: r.id,
  type: r.type as RecordType,
  amount: Number(r.amount),
  date: r.date,
  category: r.category,
  tags: r.tags,
  projectId: r.project_id ?? undefined,
  clientId: r.client_id ?? undefined,
  note: r.note ?? undefined,
  duration: r.duration ?? undefined,
  createdAt: msFromIso(r.created_at),
  isDeleted: r.deleted_at !== null ? true : undefined,
});

export const recordToInsert = (
  input: Omit<Record, 'id' | 'createdAt'>,
  userId: string,
): TablesInsert<'records'> => ({
  user_id: userId,
  type: input.type,
  amount: input.amount,
  date: input.date,
  category: input.category,
  tags: input.tags ?? [],
  project_id: input.projectId ?? null,
  client_id: input.clientId ?? null,
  note: input.note ?? null,
  duration: input.duration ?? null,
  deleted_at: input.isDeleted ? new Date().toISOString() : null,
});

export const recordToUpdate = (r: Record): TablesUpdate<'records'> => ({
  type: r.type,
  amount: r.amount,
  date: r.date,
  category: r.category,
  tags: r.tags ?? [],
  project_id: r.projectId ?? null,
  client_id: r.clientId ?? null,
  note: r.note ?? null,
  duration: r.duration ?? null,
  deleted_at: r.isDeleted ? new Date().toISOString() : null,
});

// ===== clients =====

export const clientFromRow = (r: Tables<'clients'>): Client => ({
  id: r.id,
  name: r.name,
  contactInfo: r.contact_info,
  note: r.note,
  lastInteraction: r.last_interaction ?? undefined,
  status: r.status as Client['status'],
  isDeleted: r.deleted_at !== null ? true : undefined,
});

export const clientToInsert = (
  input: Omit<Client, 'id'>,
  userId: string,
): TablesInsert<'clients'> => ({
  user_id: userId,
  name: input.name,
  contact_info: input.contactInfo,
  note: input.note,
  last_interaction: input.lastInteraction ?? null,
  status: input.status,
  deleted_at: input.isDeleted ? new Date().toISOString() : null,
});

export const clientToUpdate = (c: Client): TablesUpdate<'clients'> => ({
  name: c.name,
  contact_info: c.contactInfo,
  note: c.note,
  last_interaction: c.lastInteraction ?? null,
  status: c.status,
  deleted_at: c.isDeleted ? new Date().toISOString() : null,
});

// ===== projects =====

export const projectFromRow = (r: Tables<'projects'>): Project => ({
  id: r.id,
  name: r.name,
  description: r.description ?? undefined,
  status: r.status as ProjectStatus,
  startDate: r.start_date,
  endDate: r.end_date ?? undefined,
  clientId: r.client_id ?? undefined,
  createdAt: msFromIso(r.created_at),
  isDeleted: r.deleted_at !== null ? true : undefined,
});

export const projectToInsert = (
  input: Omit<Project, 'id' | 'createdAt'>,
  userId: string,
): TablesInsert<'projects'> => ({
  user_id: userId,
  name: input.name,
  description: input.description ?? null,
  status: input.status,
  start_date: input.startDate,
  end_date: input.endDate ?? null,
  client_id: input.clientId ?? null,
  deleted_at: input.isDeleted ? new Date().toISOString() : null,
});

export const projectToUpdate = (p: Project): TablesUpdate<'projects'> => ({
  name: p.name,
  description: p.description ?? null,
  status: p.status,
  start_date: p.startDate,
  end_date: p.endDate ?? null,
  client_id: p.clientId ?? null,
  deleted_at: p.isDeleted ? new Date().toISOString() : null,
});

// ===== tags =====

export const tagFromRow = (r: Tables<'tags'>): Tag => ({
  id: r.id,
  name: r.name,
  color: r.color,
  category: r.category as TagCategory,
  isDeleted: r.deleted_at !== null ? true : undefined,
});

export const tagToInsert = (
  input: Omit<Tag, 'id'>,
  userId: string,
): TablesInsert<'tags'> => ({
  user_id: userId,
  name: input.name,
  color: input.color,
  category: input.category,
  deleted_at: input.isDeleted ? new Date().toISOString() : null,
});

// ===== goal_cards =====

export const goalFromRow = (r: Tables<'goal_cards'>): GoalCard => ({
  id: r.id,
  title: r.title,
  type: r.type as GoalType,
  targetValue: Number(r.target_value),
  startDate: r.start_date,
  endDate: r.end_date,
  status: r.status as GoalStatus,
  isMain: r.is_main,
  tags: r.tags,
  linkedTag: r.linked_tag ?? undefined,
  createdAt: msFromIso(r.created_at),
  isDeleted: r.deleted_at !== null ? true : undefined,
});

export const goalToInsert = (
  input: Omit<GoalCard, 'id' | 'createdAt'>,
  userId: string,
): TablesInsert<'goal_cards'> => ({
  user_id: userId,
  title: input.title,
  type: input.type,
  target_value: input.targetValue,
  start_date: input.startDate,
  end_date: input.endDate,
  status: input.status,
  is_main: input.isMain,
  tags: input.tags ?? [],
  linked_tag: input.linkedTag ?? null,
  deleted_at: input.isDeleted ? new Date().toISOString() : null,
});

export const goalToUpdate = (g: GoalCard): TablesUpdate<'goal_cards'> => ({
  title: g.title,
  type: g.type,
  target_value: g.targetValue,
  start_date: g.startDate,
  end_date: g.endDate,
  status: g.status,
  is_main: g.isMain,
  tags: g.tags ?? [],
  linked_tag: g.linkedTag ?? null,
  deleted_at: g.isDeleted ? new Date().toISOString() : null,
});

// ===== user_profiles =====

export const profileFromRow = (r: Tables<'user_profiles'>): UserProfile => ({
  name: r.name,
  avatar: r.avatar_url ?? undefined,
});

export const profileToUpdate = (p: UserProfile): TablesUpdate<'user_profiles'> => ({
  name: p.name,
  avatar_url: p.avatar ?? null,
});
