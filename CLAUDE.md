# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Package manager is **pnpm** (pinned via `packageManager` in `package.json`). Don't run `npm install` — it won't honor the lockfile.

- `pnpm dev` — Vite dev server on `0.0.0.0:3000`
- `pnpm build` — production build
- `pnpm preview` — serve the built bundle
- `pnpm typecheck` — `tsc --noEmit`

No lint or test scripts are configured.

## Architecture

Single-page React app for a solopreneur finance / worktime / journal tracker. UI copy is in **Traditional Chinese** — match the existing tone when editing visible strings.

### Data layer (repository pattern — preserve it)

- `services/interfaces.ts` defines `IDataRepository`, the contract every data source must satisfy. `create*` methods take `Omit<Entity, 'id' | 'createdAt'>` and return the persisted entity — **the repository owns ID and timestamp generation**, not the hook. This keeps the contract API-ready.
- `services/storage.ts` provides `LocalStorageRepository` (singleton `repository`), the only current implementation. It serializes the whole `AppState` to `localStorage` under `soleflow_data_v2`.
- When adding new mutations, add them to `IDataRepository` first, then implement in `LocalStorageRepository` — don't reach into `localStorage` from components or hooks, and don't pre-generate IDs in the hook.
- Soft deletes are standard: most entities carry `isDeleted?: boolean`. Prefer setting the flag over hard-removing rows.
- `services/recordHelpers.ts` holds pure domain helpers (e.g. `deriveCategory`). Keep domain logic out of components.
- `services/seeder.ts` generates demo data bulk-saved via `saveData`; `useStore` auto-seeds on first load when storage is empty.

### State layer

`hooks/useStore.tsx` exports `StoreProvider` + `useStore()`. It holds the single `AppState`, awaits every repository call, and is the only sanctioned way components mutate data. All mutations return promises; `addGoalCard` returns `Promise<boolean>` (false when the 5-active-goal cap is hit). `index.tsx` → `App.tsx` → `StoreProvider` wraps everything.

### Navigation

`hooks/useNavigation.tsx` owns page routing (`currentPage`, `pageParams`, `scrolled`, `navigate`). `App.tsx` is a thin shell that composes the nav, main content switch, FAB, and `<RecordModal>`.

### Record modal

`components/RecordModal.tsx` owns its own form state and the in-modal `<ClientDrawer>`. Parents pass `initialRecord` (for edit) or `initialType` (for create) and an `onClose` callback — they do not manage form state externally.

### Styling

**Tailwind v4 via the Vite plugin** (`@tailwindcss/vite` registered in `vite.config.ts`). `index.css` is the single source of truth: it imports Tailwind, declares the theme, holds the atmospheric layer, and defines any `@utility` extensions. There is no `tailwind.config.js` — add tokens by adding CSS variables inside the `@theme { ... }` block in `index.css`. `index.tsx` imports `./index.css`; there's no `<link>` to stylesheets in `index.html` and no Tailwind CDN script.

- Palette: `primary` Terracotta, `secondary` Sage, `accent` Sand, `paper` background, `surface` warm-card tint, `ink` text, `subtle` subtitle tone.
- Type: **Fraunces + Noto Serif TC** for `font-serif` / headings (`.serif-font` class); **Commissioner + Noto Sans TC** for `font-sans` / body. Both load from Google Fonts (only remaining `<link>` in `index.html`).
- Radii: four tiers only. `rounded-bento` (2rem) for hero/featured cards and modal containers; `rounded-2xl` for standard cards and large inputs; `rounded-xl` for medium controls; `rounded-full` for pills, badges, and circular avatars. `rounded-lg` is reserved for small icon-button backgrounds. Don't introduce `rounded-md` or `rounded-3xl` — they've been deliberately collapsed into the tiers above.
- Shadows: `shadow-soft`, `shadow-float` (tinted with warm ink, not pure black).
- Animations: `animate-float`, `animate-fadeIn` are declared in `@theme` alongside their `@keyframes`. Custom utilities (e.g. `pb-safe-area`) live in the same file via `@utility`.

`.card-warm` is a plain CSS class (not a Tailwind utility) for the atmospheric terracotta/sand radial wash over `#fffefa`. Use it for featured surfaces like the dashboard hero; plain white is still fine for secondary cards.

### Evening mode

`hooks/useDaypart.tsx` reports morning/afternoon/evening based on `Date.getHours()` and mirrors it onto `document.documentElement.dataset.daypart`. `AppContent` calls the hook once so the attribute is always live. `index.css` overrides `body` background and `.card-warm` when `[data-daypart='evening']` — the paper dims toward lamp-light cream while white cards stay bright. Do not read the hour directly in components; use the hook so the whole app flips in sync.

### Empty states

`components/ui/EmptyState.tsx` renders a `.card-warm` bento card with a terracotta halo-ringed icon, bold serif title, body description, and optional ink-filled pill CTA. Pass `compact` for nested contexts (drawers, inline lists). Copy convention: lead with a warm framing ("還沒有…"/"一切才剛開始"), follow with a single sentence that describes what will go there when the user acts — never a generic "No data found." Don't add a CTA when the surrounding page already has a primary add-affordance (FAB or virtual add card).

### Toasts

`hooks/useToast.tsx` provides `ToastProvider` + `useToast()`; `ToastProvider` is mounted once inside `StoreProvider` in `App.tsx`. `showToast(text, variant?)` renders a single top-center pill styled with `.card-warm` + `border-primary/15`; a new call replaces any in-flight toast. Use the warm voice ("已記下", "已收起") rather than generic success/error language.

### TypeScript

- `jsx: react-jsx`, `noEmit: true`, `allowImportingTsExtensions: true`.
- Path alias `@/*` → project root.
- `types.ts` is the single source of truth for domain types (`Record`, `Client`, `Project`, `GoalCard`, `Tag`, `AppState`). Note the local `Record` type shadows the TS built-in `Record<K,V>` utility — import it explicitly, and don't use `Record<K,V>` in files where the domain type is in scope.
