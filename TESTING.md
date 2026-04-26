# SoleFlow E2E test plan

Manual end-to-end test plan covering every user-facing corner of the app. Each test has clear setup, steps, and expected result. Run on a clean browser profile (no extensions) unless noted.

## Test environments

You'll need to run the matrix below across **two backends** and **two viewports**.

| Axis | Values |
|---|---|
| Backend | (a) **Supabase** with `.env.local` set, fresh user signed in · (b) **LocalStorage** with `.env.local` removed |
| Viewport | (i) Desktop (≥1024px wide) · (ii) Mobile (375×667 — iPhone SE in DevTools) |

Tests marked **[both]** must run against both backends. Tests marked **[Supabase]** or **[LocalStorage]** are backend-specific. Tests marked **[mobile]** are viewport-specific.

## Setup checklists

### S1. Supabase setup
- [ ] `.env.local` has `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- [ ] Supabase Dashboard → Authentication → URL Configuration:
  - Site URL = `http://localhost:3000`
  - Redirect URLs include `http://localhost:3000/auth/callback`
- [ ] Google OAuth: Cloud Console → Credentials → Authorized redirect URIs includes `https://<ref>.supabase.co/auth/v1/callback`
- [ ] `supabase/migrations/0001_init.sql` has been applied (signup trigger seeds `user_profiles` + 4 default tags)

### S2. LocalStorage setup
- [ ] `.env.local` deleted (or `NEXT_PUBLIC_REPOSITORY=local`)
- [ ] Browser localStorage cleared for `localhost:3000`

### S3. Build/runtime baseline
- [ ] `pnpm typecheck` exits 0
- [ ] `pnpm build` exits 0 with no warnings
- [ ] `pnpm dev` starts on :3000 with no `[browser]` warnings in the dev server log
- [ ] No `width(-1) height(-1)` recharts warnings during navigation
- [ ] No `middleware/proxy is deprecated` warning at boot
- [ ] DevTools Console on the dashboard: 0 errors, 0 warnings (favicon 404 is fine)

---

## A. Authentication & session

### A1. Anonymous user is gated **[Supabase]**
- [ ] Sign out, clear cookies for `localhost:3000`
- [ ] Visit `/`, `/goals`, `/projects`, `/records`, `/advanced`, `/settings`
- [ ] **Expect**: each redirects to `/login?next=<original-path>`

### A2. `/login` and `/auth/*` are public **[Supabase]**
- [ ] Anonymous, visit `/login`
- [ ] **Expect**: page renders, no redirect loop

### A3. Magic-link login **[Supabase]**
- [ ] On `/login`, enter your email, click "寄送登入連結"
- [ ] **Expect**: success notice "已寄出登入連結到 …"
- [ ] Open the email, click the link
- [ ] **Expect**: lands on `/` with the dashboard, no `?error=` in URL
- [ ] DevTools → Application → Cookies: `sb-<ref>-auth-token` (or chunked variants) present, `httpOnly`, `Secure` (over HTTPS), `SameSite=Lax`

### A4. Google OAuth login **[Supabase]**
- [ ] On `/login`, click "用 Google 繼續"
- [ ] **Expect**: top-level navigation to `https://<ref>.supabase.co/auth/v1/authorize?...`, then `accounts.google.com`, then back to `/auth/callback`, then to `/`
- [ ] **Expect**: dashboard renders, no redirect loop back to `/login`
- [ ] DevTools → Application → Cookies after success: at least one cookie matching `sb-<ref>-auth-token` *or* `sb-<ref>-auth-token.<n>` (chunked — Google sessions are large)

### A5. Auth cookie chunking handled (regression for the fix in `lib/supabase/middleware.ts`) **[Supabase]**
- [ ] After A4, navigate between routes (`/goals`, `/records`, `/advanced`)
- [ ] **Expect**: no bounce back to `/login`, despite the chunked cookie shape

### A6. `?next=` deep-link survives login **[Supabase]**
- [ ] Anonymous, visit `/projects` (you'll bounce to `/login?next=/projects`)
- [ ] Complete login (magic link or Google)
- [ ] **Expect**: lands on `/projects`, not `/`

### A7. Open-redirect protection **[Supabase]**
- [ ] Manually visit `/auth/callback?code=xxx&next=//evil.com`
- [ ] **Expect**: redirect lands on `/`, not on `evil.com`. (`safeNext` rejects `//`.)

### A8. Sign out **[Supabase]**
- [ ] While signed in, open Settings → click 登出
- [ ] **Expect**: lands on `/login`, all `sb-*` cookies cleared
- [ ] Try to visit `/` directly
- [ ] **Expect**: redirected back to `/login`

### A9. Invalid / expired callback code **[Supabase]**
- [ ] Manually visit `/auth/callback?code=invalid-garbage`
- [ ] **Expect**: redirect to `/login?error=auth_callback_failed`, error banner shown ("登入連結失效了，請再試一次。")

### A10. Session refresh during navigation **[Supabase]**
- [ ] Sign in, then in DevTools → Application → Cookies, find `sb-<ref>-auth-token` and edit so the embedded `expires_at` is in the past (or wait until expiry)
- [ ] Navigate to a `(main)` page
- [ ] **Expect**: middleware silently refreshes, page renders normally, new cookies appear in Set-Cookie of the response

### A11. LocalStorage mode skips auth **[LocalStorage]**
- [ ] No `.env.local`, visit `/`
- [ ] **Expect**: `/login` shows "Supabase 尚未連上" banner, but `/` and other `(main)` routes also load directly without redirect (middleware passes through)

---

## B. Onboarding & first-load

### B1. First load on LocalStorage seeds demo data **[LocalStorage]**
- [ ] Clear localStorage, visit `/`
- [ ] **Expect**: dashboard renders with seeded data (records, goals, projects). Refresh persists the data.
- [ ] DevTools → Application → Local Storage: `soleflow_data_v2` key present

### B2. First load on Supabase shows empty state **[Supabase]**
- [ ] New user (run schema migration if needed), sign in, land on `/`
- [ ] **Expect**: dashboard shows the empty "還沒有焦點目標" hero card, monthly net is $0, no top projects

### B3. SSR-prefetched state — no loading flash **[Supabase]**
- [ ] DevTools → Network → throttle to "Fast 3G"
- [ ] Hard-refresh `/`
- [ ] **Expect**: dashboard renders with data on first paint; you should not see a skeleton/empty card briefly (the `loading.tsx` was removed in the migration; the layout awaits `loadAppStateServer`)

### B4. Dashboard renders without window resize (regression for the framer-motion `layout` fix) **[both]**
- [ ] Hard-refresh `/`
- [ ] **Expect**: dashboard content is visible immediately. You should NOT need to resize the browser window to see it.

### B5. Legacy localStorage import **[Supabase]**
- [ ] In DevTools console: `localStorage.setItem('soleflow_data_v2', JSON.stringify({ records: [...], goalCards: [], projects: [], clients: [], availableTags: [], userProfile: { name: 'Test' } }))`
- [ ] Refresh `/settings`
- [ ] **Expect**: a one-time "從舊版資料匯入" card appears
- [ ] Click import
- [ ] **Expect**: success toast, card disappears, data is now on Supabase. Refresh: data persists. localStorage `soleflow_data_v2` is cleared.

---

## C. Dashboard (`/`)

### C1. Greeting reflects daypart **[both]**
- [ ] Visit `/` between 06:00–11:59 → greeting starts with "早安"
- [ ] Visit `/` between 12:00–17:59 → greeting starts with "午安"
- [ ] Visit `/` between 18:00–05:59 → greeting starts with "晚安"
- [ ] (Set system clock or override via DevTools sensors → Location/Timezone)

### C2. Greeting uses `userProfile.name` **[both]**
- [ ] Settings → change name to "Foo"
- [ ] Visit `/`
- [ ] **Expect**: greeting reads "早安/午安/晚安，Foo"

### C3. Date string appears after hydration (no SSR mismatch) **[both]**
- [ ] Hard-refresh `/`
- [ ] DevTools console: should NOT show "Hydration failed" or "Text content does not match server-rendered HTML"

### C4. Hero — main goal selection **[both]**
- [ ] Add 3 goals; explicitly mark goal #2 as main
- [ ] **Expect**: dashboard hero shows goal #2's title + progress
- [ ] Unset goal #2's main flag (set goal #1 as main instead)
- [ ] **Expect**: dashboard hero updates to goal #1
- [ ] Delete the only main goal
- [ ] **Expect**: dashboard hero falls back to the first ACTIVE goal

### C5. Hero — empty state **[both]**
- [ ] Delete or archive all goals
- [ ] **Expect**: hero shows the "還沒有焦點目標" empty card. Click it → routes to `/goals`.

### C6. Hero — REVENUE goal progress **[both]**
- [ ] Create a REVENUE goal with target $10,000, startDate=today-7, endDate=today+30
- [ ] Add an INCOME record dated today for $3,500 (no project filter)
- [ ] **Expect**: hero shows progress = $3,500 / $10,000 = 35%, ring fills accordingly
- [ ] EXPENSE records and out-of-range INCOME records do NOT count

### C7. Hero — COUNT goal with linkedTag **[both]**
- [ ] Create a COUNT goal with linkedTag="客戶會議", target=5
- [ ] Add 3 records (any type) with tag "客戶會議" inside the goal date range
- [ ] **Expect**: hero shows 3/5, 60%
- [ ] Add a 4th record without the tag
- [ ] **Expect**: still 3/5

### C8. Hero — daysLeft countdown **[both]**
- [ ] Goal endDate = tomorrow
- [ ] **Expect**: subtitle shows "距離結算還有 1 天"
- [ ] endDate = yesterday
- [ ] **Expect**: subtitle shows "距離結算還有 0 天"

### C9. Monthly Net card — collapsed **[both]**
- [ ] **Expect**: card height ~200px, shows net + income + expense
- [ ] Pie chart is NOT rendered (and produces no console warnings)

### C10. Monthly Net card — expand/collapse animation **[both]**
- [ ] Click the card
- [ ] **Expect**: smooth height animation to ~280px, pie chart fades in on the right; layout shifts use framer-motion `layout` only on the outermost card
- [ ] DevTools console: NO `width(-1) height(-1)` recharts warning during the expand
- [ ] Click again to collapse → smooth back to ~200px

### C11. Pie chart — categories **[both]**
- [ ] Add 3 INCOME records with categories "A" ($5k), "B" ($3k), "C" ($2k) all in current month
- [ ] Expand the monthly net card
- [ ] **Expect**: pie has 3 slices, sized proportionally, hover shows formatted value `$5,000` etc.

### C12. Top projects — selection **[both]**
- [ ] Create 4 projects, add INCOME records this month: P1=$10k, P2=$5k, P3=$3k, P4=$1k
- [ ] **Expect**: dashboard shows P1 (1st, accent ring), P2 (2nd, stone), P3 (3rd, stone-light); P4 not shown (only top 3)

### C13. Top projects — empty state **[both]**
- [ ] Archive/delete all projects, or have no INCOME this month
- [ ] **Expect**: card shows "本月尚無專案營收" empty state

### C14. Quick actions — open record modal **[both]**
- [ ] Click "記收入"
- [ ] **Expect**: record modal opens with type=INCOME pre-selected
- [ ] Click "記支出"
- [ ] **Expect**: modal opens with type=EXPENSE

### C15. Hero card click → /goals **[both]**
- [ ] Click anywhere in the hero (not a button)
- [ ] **Expect**: navigates to `/goals`

---

## D. Goals (`/goals`)

### D1. CRUD an ACTIVE goal **[both]**
- [ ] Click the "+" button → modal opens
- [ ] Fill: title, type=REVENUE, target=10000, startDate=today, endDate=today+30, optional linkedTag
- [ ] Submit
- [ ] **Expect**: goal appears in the list with status=ACTIVE
- [ ] Click edit → change title → save → list updates
- [ ] Click delete (or archive in some flows) → confirmation → goal removed (soft-deleted on Supabase)

### D2. Set as main **[both]**
- [ ] With ≥2 ACTIVE goals, click "設為焦點" (or equivalent) on goal #2
- [ ] **Expect**: only goal #2 has the main badge; previous main is unset (mutex enforced both client-side and via DB exclusion constraint)

### D3. Archive a goal **[both]**
- [ ] Click 封存 (archive) on an ACTIVE goal
- [ ] **Expect**: status becomes ARCHIVED, isMain=false, no longer counted in the 5-goal cap

### D4. 5-active-goal cap **[both]**
- [ ] Add 5 ACTIVE goals
- [ ] Try to add a 6th
- [ ] **Expect**: client refuses (`addGoalCard` returns false), shows error toast or message
- [ ] **[Supabase]**: even if the client check is bypassed, the DB trigger `enforce_active_goal_cap` rejects the insert with an error

### D5. Cannot create overlapping `is_main` goals **[Supabase]**
- [ ] In Supabase SQL Editor, manually try to insert two rows with `is_main=true` for the same user
- [ ] **Expect**: PostgreSQL exclusion constraint rejects the second insert

### D6. Empty state **[both]**
- [ ] Delete all goals
- [ ] **Expect**: page shows the "還沒有目標" empty state with CTA

---

## E. Projects (`/projects` and `/projects/[id]`)

### E1. CRUD a project **[both]**
- [ ] Click "+" → fill name + description → save
- [ ] **Expect**: project appears in the list
- [ ] Edit name → save → list updates
- [ ] Delete → confirmation → soft-deleted (Supabase) or removed (LocalStorage)

### E2. Deep link to a specific project **[both]**
- [ ] Note a project's id from the URL or DevTools
- [ ] Visit `/projects/<id>` directly
- [ ] **Expect**: that project is selected/expanded on load

### E3. Project revenue calculation **[both]**
- [ ] Add INCOME records this month assigned to project P
- [ ] Visit `/projects/<P.id>`
- [ ] **Expect**: project shows total revenue = sum of those INCOME records

### E4. Empty state **[both]**
- [ ] Delete all projects → **Expect** "還沒有專案" empty state

---

## F. Clients / Partners (`/partners`)

### F1. CRUD a client **[both]**
- [ ] Add a client (name, optional contact info) → list updates
- [ ] Edit → save → updates
- [ ] Archive → soft-deleted, removed from list

### F2. Quick-pick from record modal **[both]**
- [ ] In Record Modal, click "選擇客戶"
- [ ] **Expect**: ClientDrawer opens with the active clients list
- [ ] Pick a client → drawer closes, name shows in the modal field

### F3. Empty state **[both]**
- [ ] Archive/delete all → **Expect** empty card

---

## G. Records (`/records`)

### G1. Filter by type via URL **[both]**
- [ ] Visit `/records?filter=INCOME`
- [ ] **Expect**: only INCOME records shown
- [ ] `/records?filter=EXPENSE` → only EXPENSE
- [ ] `/records` (no param) → all

### G2. Tag filter **[both]**
- [ ] Click a tag chip
- [ ] **Expect**: list narrows to records with that tag
- [ ] Click again → clears the filter

### G3. Add INCOME via FAB **[both]**
- [ ] Click the floating "+" (記一筆)
- [ ] **Expect**: modal opens with INCOME pre-selected
- [ ] Fill amount, date, optional category/tags/project/client → save
- [ ] **Expect**: record appears at top of timeline; modal closes; toast "已記下"

### G4. Add EXPENSE **[both]**
- [ ] From dashboard "記支出" button or by toggling type in the modal
- [ ] Same flow as G3

### G5. Edit a record **[both]**
- [ ] Click an existing record → modal opens with values pre-filled
- [ ] Change amount → save → list updates

### G6. Delete a record **[both]**
- [ ] In edit mode → delete → confirmation → record removed
- [ ] **[Supabase]**: row not actually deleted, only `deleted_at` set; `select * from records where deleted_at is null` no longer includes it

### G7. Validation: required fields **[both]**
- [ ] Open modal, leave amount empty, try to save
- [ ] **Expect**: form refuses to submit, focus on the empty field

### G8. Tag autocomplete / category derivation **[both]**
- [ ] Add a record with category not in `availableTags`
- [ ] **Expect**: record saves; consider whether the new tag was/should be added (verify behavior matches `lib/domain/record-helpers.ts#deriveCategory`)

### G9. Cross-month timeline grouping **[both]**
- [ ] Add records spanning 3 months
- [ ] Scroll the timeline
- [ ] **Expect**: records group by month with section headers; sort is descending (latest first)

---

## H. Tags (Settings → 標籤管理)

### H1. Add tag per category **[both]**
- [ ] Settings → switch tab to "收入"
- [ ] Add tag "新收入" → appears in the green list
- [ ] Switch to "支出" → "新收入" is NOT shown there

### H2. Cannot add duplicate **[both]**
- [ ] Try to add an existing tag name in the same category
- [ ] **Expect**: silently no-ops (doesn't crash)

### H3. Delete tag **[both]**
- [ ] Click X on a tag → soft-deleted, disappears

### H4. Default tags from signup trigger **[Supabase]**
- [ ] New user, sign in, visit Settings → Tags
- [ ] **Expect**: 4 default tags exist (per `handle_new_user` trigger). Verify their names + categories match `0001_init.sql`.

---

## I. Settings (`/settings`)

### I1. Update profile name **[both]**
- [ ] Change input → blur (click away)
- [ ] **Expect**: name persists; dashboard greeting reflects new name on next visit

### I2. Avatar upload size limit **[both]**
- [ ] Pick an image >2MB
- [ ] **Expect**: alert "圖片大小請小於 2MB", no upload
- [ ] Pick an image <2MB → uploads as base64, avatar appears

### I3. Avatar removal **[both]**
- [ ] Click 移除大頭貼 → confirmation → avatar reverts to default User icon

### I4. Export data **[both]**
- [ ] Click 匯出資料 → JSON file downloads named `soleflow_backup.json`
- [ ] Open the file → contains records, clients, goals, projects, tags, userProfile

### I5. Import data — happy path **[LocalStorage]**
- [ ] Pick the JSON exported in I4 → alert "資料還原成功！"
- [ ] All data appears

### I6. Import data — invalid file **[LocalStorage]**
- [ ] Pick a non-JSON file or a JSON without `records` key
- [ ] **Expect**: alert "無效的備份檔案。", no state change

### I7. Import data — Supabase rejects bulk save **[Supabase]**
- [ ] Pick a valid JSON
- [ ] **Expect**: alert "無效的備份檔案。" because `SupabaseRepository.saveData` throws (this is the transactional `importData` behavior — UI state only updates after successful persist)
- [ ] **Note**: legitimate Supabase import goes through the LegacyImport card instead (see B5)

### I8. Reset data **[both]**
- [ ] Click 重置資料 → first confirm dialog → second confirm → all records, goals, etc. deleted; page reloads

### I9. Load demo data **[both]**
- [ ] Confirm prompt → demo records / clients / projects / goals appear; toast "範例資料已載入"

### I10. Sign out **[Supabase]**
- [ ] Click 登出 → POST to `/auth/signout` → redirected to `/login`, cookies cleared

---

## J. Advanced (`/advanced`)

### J1. Date range filter **[both]**
- [ ] Default: current month range
- [ ] Change start to 30 days ago → list, totals, and both charts update

### J2. Type filter **[both]**
- [ ] Switch select to "只看收入" → only INCOME rows + chart data; totals.expense=0

### J3. Search **[both]**
- [ ] Type "客戶" in search → narrows to records whose category, note, or any tag matches case-insensitively

### J4. Trend chart renders **[both]**
- [ ] **Expect**: AreaChart renders with income (green) and expense (red) lines/areas. Tooltip on hover shows date + values. NO `width(-1) height(-1)` warning.

### J5. Top categories chart renders **[both]**
- [ ] **Expect**: horizontal BarChart, top 8 categories, terracotta bars. Tooltip works. No console warnings.

### J6. Empty data charts **[both]**
- [ ] Set date range to a future month with no records
- [ ] **Expect**: charts render gracefully (empty/zero data), no crash, no errors

### J7. Data table **[both]**
- [ ] **Expect**: shows `filteredData.length` row count and the records below
- [ ] Sort/filter behavior matches the chart data above

---

## K. Cross-cutting

### K1. Mobile sidebar replaced with bottom nav **[mobile]**
- [ ] Resize to ≤768px
- [ ] **Expect**: top header with title + date, bottom nav with 5 icons; desktop sidebar hidden
- [ ] Tap each nav item → routes correctly; active state highlights

### K2. Pinch-zoom works **[mobile]**
- [ ] Two-finger pinch on any page (after the viewport-meta cleanup)
- [ ] **Expect**: page zooms (not blocked); regression check for the `userScalable: false` removal

### K3. FAB stays accessible on mobile **[mobile]**
- [ ] FAB is positioned just above the bottom nav, doesn't overlap nav items

### K4. Evening mode tinting **[both]**
- [ ] Visit `/` after 18:00 (or set system clock)
- [ ] **Expect**: `<html data-daypart="evening">`; paper background dims to lamp-light cream; `.card-warm` blends darker

### K5. Toast: shows once at a time **[both]**
- [ ] Trigger two toasts in quick succession (e.g. add tag twice fast)
- [ ] **Expect**: only the latest toast is visible; styled with `.card-warm` + primary border

### K6. Page navigation — single transition (regression for the `loading.tsx` removal) **[both]**
- [ ] Click between routes (e.g. dashboard → records → goals)
- [ ] **Expect**: a single fade-in/out per route change. No "skeleton-then-snap" double-load flash.

### K7. Browser back / forward **[both]**
- [ ] Navigate forward through 3 routes, then click back
- [ ] **Expect**: returns through history, content restored correctly

### K8. Refresh persists state **[both]**
- [ ] On any page, F5
- [ ] **Expect**: state matches what was just shown (no data loss; loaded from repository)

### K9. Tab focus / blur **[both]**
- [ ] Switch tabs and back
- [ ] **Expect**: no console errors, no extra refetches

### K10. RLS isolation **[Supabase]**
- [ ] Sign in as user A, create some records
- [ ] Sign out, sign in as user B (different email/Google account)
- [ ] **Expect**: B sees zero data; cannot fetch A's rows even via direct Supabase JS in DevTools

### K11. Repository selection logic **[both]**
- [ ] Set `NEXT_PUBLIC_REPOSITORY=local` with Supabase env vars present → app uses LocalStorage
- [ ] Unset, with Supabase env vars present → app uses Supabase
- [ ] Unset, with Supabase env vars absent → app uses LocalStorage

---

## L. Negative paths & error handling

### L1. Supabase down / network error **[Supabase]**
- [ ] Block `*.supabase.co` in DevTools → Network → Request blocking
- [ ] Try to add a record
- [ ] **Expect**: mutation rejects, UI doesn't get into a stuck state, no white-screen crash

### L2. Stale session refresh fails **[Supabase]**
- [ ] Tamper with the auth cookie value (corrupt it)
- [ ] Visit `/`
- [ ] **Expect**: middleware/getUser detects invalid session, redirects to `/login`

### L3. Concurrent goal creation hits the cap **[Supabase]**
- [ ] With 4 active goals, in two tabs simultaneously click "create new" within 1s of each other
- [ ] **Expect**: one succeeds, the second either fails the client check OR is rejected by `enforce_active_goal_cap`. State doesn't end up with 6 active goals.

### L4. JS disabled gracefully **[both]**
- [ ] DevTools → command palette → "Disable JavaScript" → reload
- [ ] **Expect**: SSR'd HTML is readable (the dashboard hero text appears); interactivity is gone (acceptable — this is a JS-mandatory app)

### L5. Console: no errors after a 5-minute exploration **[both]**
- [ ] Click around the app for ~5 minutes
- [ ] **Expect**: DevTools Console shows no red errors. (Yellow warnings like favicon 404 acceptable.)

---

## M. Build & infrastructure

### M1. Production build runs **[both]**
- [ ] `pnpm build && pnpm start` — visit `/login` and complete a login
- [ ] **Expect**: parity with dev mode

### M2. Middleware probe **[Supabase]**
- [ ] Add `res.headers.set('x-mw-probe', 'fired')` to `proxy.ts` temporarily
- [ ] Hit any route → response has `x-mw-probe: fired` header
- [ ] **Expect**: confirms `proxy.ts` is wired up (this is sanity for Vercel deploys; we used it during the Next 16 migration)

### M3. Vercel preview matches local **[Supabase]**
- [ ] Push branch → Vercel creates preview deploy
- [ ] Smoke A1, A4 (Google), C1, G3 against preview URL
- [ ] **Expect**: works after preview URL is added to Supabase Redirect URLs

### M4. db:push round-trips **[Supabase]**
- [ ] Add a no-op migration like `supabase/migrations/0002_test.sql` containing `select 1;`
- [ ] `pnpm db:push` → applies, no error
- [ ] `pnpm db:types` → regenerates `lib/supabase/database.types.ts`, no diff (since the migration was a no-op)
- [ ] Roll the test migration back

---

## N. Regression anchors (the bugs we just fixed)

These are the specific changes from the recent migration. Each must pass.

- [ ] **N1** — Dashboard renders without browser resize on first visit (B4).
- [ ] **N2** — `pnpm dev` shows no "middleware deprecated" warning at boot (S3).
- [ ] **N3** — `width(-1) height(-1)` recharts warning never appears in console — neither on Dashboard expand (C10) nor on /advanced (J4, J5).
- [ ] **N4** — No "page-loaded-twice" flicker between routes (K6).
- [ ] **N5** — Pinch-zoom restored on mobile (K2).
- [ ] **N6** — Greeting and date string are computed via `useDaypart` and client-mount `useEffect`; no hydration warnings in console (C3).
- [ ] **N7** — Importing a Supabase-formatted backup via Settings shows the correct alert and never silently desyncs UI from DB (I7).
- [ ] **N8** — Google OAuth login does NOT loop back to `/login`; chunked auth cookies are recognized by middleware (A4, A5).

---

## How to use this document

- Run **S1, S2, S3** first.
- For a smoke pass: run all **A**, **C**, **G**, **K6**, **N**.
- For a release pass: run every section.
- For a backend-specific verification: filter by `[Supabase]` or `[LocalStorage]` tags.
- Failures: file a bug with the test ID (e.g. "C10 fails — recharts warning during expand"), browser+OS, and DevTools console output.
