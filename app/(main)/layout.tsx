import type { ReactNode } from 'react';
import { MainShell } from '@/components/shell/MainShell';

// IMPORTANT: this layout intentionally does NOT call `loadAppStateServer()` even
// though the helper still exists. Doing so re-runs 6 Supabase queries on every
// client-side navigation between (main) routes, because the layout is dynamic
// (it reads auth cookies via `proxy.ts` → `lib/supabase/middleware.ts`). The
// fetched data was being thrown away anyway: `StoreProvider` only reads
// `initialState` on first mount, so subsequent server fetches were pure waste,
// adding ~1–2s to every section click. The client-side fallback in
// `useStore.tsx` (which calls `repository.loadData()` once on mount and keeps
// the result for the whole session) handles initial load correctly and stays
// free across navigation.
export default function MainLayout({ children }: { children: ReactNode }) {
  return <MainShell initialState={null}>{children}</MainShell>;
}
