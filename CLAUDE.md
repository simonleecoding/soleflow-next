# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Package manager is **pnpm** (pinned via `packageManager` in `package.json`). Don't run `npm install` — it won't honor the lockfile.

- `pnpm dev` — Next.js dev server on `0.0.0.0:3000`
- `pnpm build` — production build
- `pnpm start` — serve the built bundle
- `pnpm typecheck` — `tsc --noEmit`
- `pnpm build:pages` — static UI demo export into `out/` (see "Static demo")
- `pnpm pages:publish` — build the demo and force-push it to the `gh-pages` branch
- `pnpm db:push` — apply `supabase/migrations/*` to the linked project
- `pnpm db:reset` — reset the linked database and re-apply migrations (destructive)
- `pnpm db:types` — regenerate `lib/supabase/database.types.ts` from the linked project

No lint or test scripts are configured.

## Architecture

Next.js 15 App Router app for a solopreneur finance / worktime / journal tracker. UI copy is in **Traditional Chinese** — match the existing tone when editing visible strings. Target audience is 20–40 year old one-person entrepreneurs; the daily-mood warmth of the design is a product principle, not polish.

### Folder structure

```
app/
  (auth)/                         # /login, /auth/callback, /auth/signout — no StoreProvider
  (main)/                         # all authed routes; server layout prefetches AppState
    layout.tsx                    # server component; calls loadAppStateServer, renders MainShell
    page.tsx, goals/, projects/, ...
  globals.css                     # theme + atmosphere; see "Styling"
  layout.tsx                      # root html/body, fonts, metadata
components/
  shell/MainShell.tsx             # client shell: sidebar, FAB, mobile nav, providers
  ui/                             # design primitives (EmptyState, BentoTab)
features/                         # domain slices — components + server actions co-located
  records/ goals/ projects/ clients/ dashboard/ advanced/ settings/ tags/
    components/                   # presentational + container components for the feature
    actions.ts                    # "use server" mutations (records/clients/projects/goals/tags/settings)
hooks/                            # cross-cutting client hooks
  useStore.tsx useRecordModal.tsx useToast.tsx useDaypart.tsx
lib/
  supabase/                       # browser/server/middleware clients + generated types
  repository/                     # IDataRepository + LocalStorage + Supabase impls + mappers
  domain/                         # pure helpers (record-helpers, seeder)
proxy.ts                          # refreshes Supabase session, gates (main) routes (Next 16 deprecated `middleware.ts` in favor of `proxy.ts`)
supabase/
  migrations/0001_init.sql        # schema, RLS, signup trigger, goal-cap trigger
  config.toml seed.sql
types.ts                          # domain types
```

Keep domain logic inside `features/` and `lib/domain/`. Never reach into the DB directly from components — route through the repository, a server action, or `loadAppStateServer`.

### Data layer (repository pattern — preserve it)

- `lib/repository/interface.ts` defines `IDataRepository`, the contract every data source must satisfy. `create*` methods take `Omit<Entity, 'id' | 'createdAt'>` and return the persisted entity — **the repository owns ID and timestamp generation**, not the hook.
- Two implementations live behind the `repository` barrel (`lib/repository/index.ts`):
  - `LocalStorageRepository` (`lib/repository/local-storage.ts`) — pre-auth fallback; serializes the whole `AppState` to `localStorage` under `soleflow_data_v2`.
  - `SupabaseRepository` (`lib/repository/supabase-repository.ts`) — reads via the browser client, writes via server actions in `features/*/actions.ts`. Bulk methods (`saveData`, `clearData`) throw on this implementation; seed / reset / import each get their own purpose-built server action.
- Selection rule: `NEXT_PUBLIC_REPOSITORY=local|supabase` wins when set; otherwise Supabase is used iff `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` are present, else LocalStorage.
- Column mapping (snake_case ↔ camelCase, `deleted_at` ↔ `isDeleted`, ISO string ↔ epoch ms for `createdAt`) lives in `lib/repository/mappers.ts`. Don't write snake_case outside `lib/**` or `features/*/actions.ts`.
- Soft deletes are standard: entities carry `isDeleted?: boolean` in TS, `deleted_at timestamptz` in the DB. Prefer setting the flag over hard-removing rows.
- `lib/domain/record-helpers.ts` holds pure domain helpers (e.g. `deriveCategory`). Keep domain logic out of components.
- `lib/domain/seeder.ts` generates demo data; used by the opt-in demo loader and the LocalStorage auto-seed on first load.

### State layer

`hooks/useStore.tsx` exports `StoreProvider` + `useStore()`. It holds the single `AppState`, awaits every repository call, and is the only sanctioned way components mutate data. All mutations return promises; `addGoalCard` returns `Promise<boolean>` (false when the 5-active-goal cap is hit — the DB also enforces this via a trigger).

`StoreProvider` accepts an optional `initialState`. The `(main)` server layout calls `loadAppStateServer()` and passes the result — when Supabase is configured and the user is signed in, the dashboard renders with real data on first paint, no loading flash. When `initialState` is null (no Supabase / anonymous), the provider falls back to loading from the repository on mount.

### Routing

Pages are regular Next.js App Router routes under `app/(main)/`; `usePathname()` drives the sidebar / mobile-nav active state. `useRouter()` and `<Link>` handle navigation. Deep-link params like `?filter=INCOME` on `/records` and `/projects/[id]` for pre-selecting a project replace the old `pageParams` object.

### Record modal

`features/records/components/RecordModal.tsx` owns its form state and the in-modal `<ClientDrawer>`. The modal is rendered once inside `MainShell`, and callers open it via `useRecordModal()` — `openAdd(type)` for create, `openEdit(record)` for edit, `close()` to dismiss. Do not render `RecordModal` elsewhere; do not reintroduce prop-drilled `onEdit` / `onAddRecord` callbacks.

### Auth

Magic-link email + Google OAuth via Supabase. `proxy.ts` → `lib/supabase/middleware.ts#updateSession` refreshes the session on every request and redirects anonymous users from `(main)/*` to `/login`. Callback at `/auth/callback` exchanges the OAuth / OTP code for a session. Sign-out POSTs to `/auth/signout`. (Next 16 deprecates the root-level `middleware.ts` convention: the file is now `proxy.ts` and the exported function is `proxy`. The `lib/supabase/middleware.ts` helper keeps its historical name — only the Next-convention file at the repo root changes.)

The three-file pattern is canonical:
- `lib/supabase/browser.ts` — `createBrowserClient` for client components
- `lib/supabase/server.ts` — `createServerClient` for server components, server actions, route handlers
- `lib/supabase/middleware.ts` — session refresh + redirect logic

`lib/supabase/auth-helpers.ts#requireUser()` is the shortcut for server actions: returns `{ supabase, userId }` or throws. RLS still enforces ownership at the DB level; `requireUser` just saves the duplicate `getUser()` lookup.

If the Supabase env vars are missing, the middleware passes through and `/login` shows a configuration notice — the app stays usable on LocalStorage during setup.

### Supabase schema

`supabase/migrations/0001_init.sql` is the source of truth for the DB:
- Every table has `user_id uuid references auth.users(id) on delete cascade` and full RLS (`auth.uid() = user_id`).
- Soft delete via `deleted_at timestamptz`; partial indexes `where deleted_at is null` keep hot queries fast.
- `handle_new_user` trigger seeds `user_profiles` + four default tags on signup.
- `enforce_active_goal_cap` trigger caps active/concluded goals per user at 5.
- Goal `is_main` uniqueness enforced via `btree_gist` exclusion constraint (at most one live main goal per user).
- `records.tags` and `goal_cards.tags` are `text[]` of tag names (not ids) to match the existing client behavior; GIN-indexed.

When changing the schema: add a new migration under `supabase/migrations/`, don't edit `0001_init.sql`. After migrating, run `pnpm db:types` to regenerate the canonical `Database` type.

### Styling

**Tailwind v4 via the PostCSS plugin** (`@tailwindcss/postcss` registered in `postcss.config.mjs`). `app/globals.css` is the single source of truth: it imports Tailwind, declares the theme, holds the atmospheric layer, and defines any `@utility` extensions. There is no `tailwind.config.js` — add tokens by adding CSS variables inside the `@theme { ... }` block in `app/globals.css`. Fonts load via a `<link>` in the root `app/layout.tsx` head.

- Palette: `primary` Terracotta, `secondary` Sage, `accent` Sand, `paper` background, `surface` warm-card tint, `ink` text, `subtle` subtitle tone.
- Type: **Fraunces + Noto Serif TC** for `font-serif` / headings (`.serif-font` class); **Commissioner + Noto Sans TC** for `font-sans` / body.
- Radii: four tiers only. `rounded-bento` (2rem) for hero/featured cards and modal containers; `rounded-2xl` for standard cards and large inputs; `rounded-xl` for medium controls; `rounded-full` for pills, badges, and circular avatars. `rounded-lg` is reserved for small icon-button backgrounds. Don't introduce `rounded-md` or `rounded-3xl` — they've been deliberately collapsed into the tiers above.
- Shadows: `shadow-soft`, `shadow-float` (tinted with warm ink, not pure black).
- Animations: `animate-float`, `animate-fadeIn` are declared in `@theme` alongside their `@keyframes`. Custom utilities (e.g. `pb-safe-area`) live in the same file via `@utility`.

`.card-warm` is a plain CSS class (not a Tailwind utility) for the atmospheric terracotta/sand radial wash over `#fffefa`. Use it for featured surfaces like the dashboard hero and modal backdrops; plain white is still fine for secondary cards.

### Evening mode

`hooks/useDaypart.tsx` reports morning/afternoon/evening based on `Date.getHours()` and mirrors it onto `document.documentElement.dataset.daypart`. `MainShell` calls the hook once so the attribute is always live. `app/globals.css` overrides `body` background and `.card-warm` when `[data-daypart='evening']` — the paper dims toward lamp-light cream while white cards stay bright. Do not read the hour directly in components; use the hook so the whole app flips in sync.

### Empty states

`components/ui/EmptyState.tsx` renders a `.card-warm` bento card with a terracotta halo-ringed icon, bold serif title, body description, and optional ink-filled pill CTA. Pass `compact` for nested contexts (drawers, inline lists). Copy convention: lead with a warm framing ("還沒有…"/"一切才剛開始"), follow with a single sentence that describes what will go there when the user acts — never a generic "No data found." Don't add a CTA when the surrounding page already has a primary add-affordance (FAB or virtual add card).

### Toasts

`hooks/useToast.tsx` provides `ToastProvider` + `useToast()`; `ToastProvider` is mounted once inside `MainShell`. `showToast(text, variant?)` renders a single top-center pill styled with `.card-warm` + `border-primary/15`; a new call replaces any in-flight toast. Use the warm voice ("已記下", "已收起") rather than generic success/error language.

### Static demo (GitHub Pages)

`pnpm build:pages` sets `NEXT_PUBLIC_STATIC_DEMO=1`, which switches `next.config.ts` to `output: 'export'` under the `/soleflow-next` base path. It is a UI/UX showcase with no server, so the build must contain no proxy, route handler, or server action:

- `pageExtensions: ['tsx']` drops `proxy.ts` and the `route.ts` handlers. Keep pages/layouts as `.tsx` and server-only route conventions as `.ts`.
- `turbopack.resolveExtensions` resolves `*.static.ts(x)` ahead of the regular file. A client-reachable module that imports a server action needs a `.static` sibling (today: `lib/repository/index.static.ts`, `features/settings/components/LegacyImport.static.tsx`) or the export fails with "Server Actions are not supported with static export".
- `lib/static-demo.ts` exports `IS_STATIC_DEMO` for the few runtime differences (login walks straight in, sign-out goes to `/login`) and `projectHref()` — the export can't serve `/projects/<id>`, so the demo deep-links with `/projects?id=`.

The normal build must stay unaffected: after touching any of this, run both `pnpm build` and `pnpm build:pages`.

### TypeScript

- `jsx: react-jsx` (set by Next 16's build-time tsconfig reconciliation — Next owns the transform), `noEmit: true`, `strict: false` inherited from the Vite setup. Don't revert to `preserve`; Next 16's type check will rewrite it back.
- Path alias `@/*` → project root. Prefer it over long relative chains; every cross-directory import in `features/**`, `app/**`, `lib/**` should use `@/`.
- `types.ts` is the single source of truth for domain types (`Record`, `Client`, `Project`, `GoalCard`, `Tag`, `AppState`). Note the local `Record` type shadows the TS built-in `Record<K,V>` utility — import it explicitly, and don't use `Record<K,V>` in files where the domain type is in scope.
- `lib/supabase/database.types.ts` mirrors the DB schema. Regenerate with `pnpm db:types` after migrations; don't hand-edit after the first project link.

### Environment

- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase project credentials (public).
- `NEXT_PUBLIC_REPOSITORY` — optional override, `local` or `supabase`. Leave unset in production.

`.env.example` tracks the list. `.env.local` is gitignored; never commit secrets.
