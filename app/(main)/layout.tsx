import type { ReactNode } from 'react';
import { MainShell } from '@/components/shell/MainShell';
import { loadAppStateServer } from '@/lib/repository/server-fetch';

export default async function MainLayout({ children }: { children: ReactNode }) {
  // Soft-fail: transient Supabase errors shouldn't take down the whole authed tree.
  // StoreProvider falls back to the client-side loader when initialState is null.
  let initialState = null;
  try {
    initialState = await loadAppStateServer();
  } catch (err) {
    console.error('[MainLayout] loadAppStateServer failed', err);
  }
  return <MainShell initialState={initialState}>{children}</MainShell>;
}
