import type { FC } from 'react';

// Static-demo variant (see `lib/repository/index.static.ts`). The real card moves
// pre-Supabase localStorage data into Supabase through a server action; the demo has
// neither, and its localStorage *is* the live data.
export const LegacyImport: FC = () => null;
