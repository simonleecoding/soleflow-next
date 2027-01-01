// Static-demo variant of the repository barrel. `pnpm build:pages` resolves `*.static.ts(x)`
// ahead of the regular file (see `turbopack.resolveExtensions` in next.config.ts).
//
// LocalStorage only: importing SupabaseRepository would pull its server actions into the
// bundle, and `output: 'export'` rejects any build that contains one.
export type { IDataRepository } from './interface';
export { repository } from './local-storage';
