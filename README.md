<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# SoleFlow

Solopreneur companion app for tracking income, expenses, worktime, and journal entries. Built with **Next.js 16 + React 19 + Supabase**; data lives in Postgres with RLS, auth via magic-link email or Google OAuth.

## Run locally

**Prerequisites:** Node.js >=20.9 (Next.js 16 requirement) and [pnpm](https://pnpm.io) >=10.

```sh
pnpm install
cp .env.example .env.local   # then fill in the Supabase keys
pnpm dev
```

Without Supabase keys the app boots against a local `localStorage` fallback — useful for UI work before provisioning a database.

## Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Next.js dev server on :3000 |
| `pnpm build` | Production build |
| `pnpm start` | Serve the built bundle |
| `pnpm build:pages` | Static UI demo build into `out/` (see below) |
| `pnpm pages:publish` | Build the demo and push it to the `gh-pages` branch |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm db:push` | Apply `supabase/migrations/*` to the linked project |
| `pnpm db:reset` | Reset + re-apply (destructive) |
| `pnpm db:types` | Regenerate `lib/supabase/database.types.ts` via HTTPS (uses `$SUPABASE_PROJECT_ID`) |

## Setting up Supabase

1. Create a project at [supabase.com](https://supabase.com) and note the project ref (the short id in *Project Settings → API*).
2. Apply the schema:
   - **Via Dashboard (no CLI egress needed):** paste `supabase/migrations/0001_init.sql` into *SQL Editor → Run*.
   - **Via CLI:** `supabase link --project-ref <ref>` then `pnpm db:push` (requires outbound port 5432).
3. Fill `.env.local`:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
   SUPABASE_PROJECT_ID=<ref>
   ```
4. Regenerate types (HTTPS, bypasses 5432): `SUPABASE_PROJECT_ID=<ref> pnpm db:types`.
5. Configure auth providers in *Authentication → Providers*:
   - **Email** is on by default (magic link works out of the box).
   - **Google**: add OAuth Client ID + Secret from Google Cloud Console; set the authorized redirect URI to the one Supabase shows you (typically `https://<ref>.supabase.co/auth/v1/callback`).
6. Add allowed redirect URLs in *Authentication → URL Configuration*:
   - `http://localhost:3000/auth/callback`
   - `https://<your-vercel-domain>/auth/callback`
   - `https://*.<your-project>.vercel.app/auth/callback` (for preview deployments)

## Deploying to Vercel

Push the repo and import it in Vercel. Set these env vars in *Project Settings → Environment Variables* (check Production, Preview, Development):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Preview deployments work on `*.vercel.app` domains — make sure those match the Supabase redirect allowlist from step 6 above. No `vercel.json` is required; Next.js is detected automatically.

## Static UI demo (GitHub Pages)

A backend-free build for reviewing the UI/UX lives at <https://simonleecoding.github.io/soleflow-next/>. It is a Next.js static export: no auth, no Supabase, no server. Every visitor gets seeded demo data kept in their own browser's `localStorage`.

```sh
pnpm pages:publish   # build into out/ and force-push it to the gh-pages branch
```

GitHub Pages serves the `gh-pages` branch (*Settings → Pages*). The demo is not rebuilt automatically — re-run the command to refresh it.

If you're migrating a browser with pre-Supabase data (`localStorage['soleflow_data_v2']`), open `/settings` — a one-time import card appears.
