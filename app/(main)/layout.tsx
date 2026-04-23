import { MainShell } from '@/components/shell/MainShell';
import { loadAppStateServer } from '@/lib/repository/server-fetch';

export default async function MainLayout({ children }: { children: React.ReactNode }) {
  const initialState = await loadAppStateServer();
  return <MainShell initialState={initialState}>{children}</MainShell>;
}
