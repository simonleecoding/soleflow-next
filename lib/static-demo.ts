/**
 * True only in the static GitHub Pages build (`pnpm build:pages`). That build is a plain
 * `output: 'export'` bundle for UI/UX review: no proxy, route handlers, server actions or
 * Supabase. The app runs entirely on the LocalStorage repository with seeded demo data.
 */
export const IS_STATIC_DEMO = process.env.NEXT_PUBLIC_STATIC_DEMO === '1';

/**
 * A static export can only serve dynamic segments enumerated at build time, and project ids
 * are generated in the browser — so the demo deep-links by query string instead.
 */
export const projectHref = (id: string) =>
  IS_STATIC_DEMO ? `/projects?id=${encodeURIComponent(id)}` : `/projects/${id}`;
