import type { IDataRepository } from './interface';
import { repository as localRepository } from './local-storage';
import { SupabaseRepository } from './supabase-repository';

export type { IDataRepository } from './interface';

const mode = process.env.NEXT_PUBLIC_REPOSITORY;
const hasSupabaseEnv = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
);

// Prefer the explicit env choice. Fall back to Supabase only when its env is configured;
// otherwise stay on LocalStorage so the migration path keeps working before Supabase is set up.
const selected: IDataRepository =
  mode === 'local' ? localRepository
    : mode === 'supabase' ? new SupabaseRepository()
    : hasSupabaseEnv ? new SupabaseRepository()
    : localRepository;

export const repository = selected;
