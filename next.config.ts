import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    // Supabase Storage (for future avatar uploads). Matches any project's public buckets.
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
};

// Static demo for GitHub Pages (`pnpm build:pages`) — see `lib/static-demo.ts`.
const staticDemoConfig: NextConfig = {
  output: 'export',
  // Project sites are served from `https://<user>.github.io/<repo>/`.
  basePath: process.env.PAGES_BASE_PATH || undefined,
  // Emit `route/index.html` so every route resolves on a plain static host.
  trailingSlash: true,
  // Pages and layouts are all `.tsx`; the server-only conventions (`proxy.ts`, the
  // `route.ts` handlers under `app/(auth)/auth`) are `.ts`. A static export can't contain
  // those, so this build only picks up `.tsx`.
  pageExtensions: ['tsx'],
  // Server actions can't exist anywhere in a static export's module graph. The two modules
  // that import them have a `*.static.ts(x)` sibling, which this build resolves first.
  turbopack: {
    resolveExtensions: ['.static.tsx', '.static.ts', '.tsx', '.ts', '.jsx', '.js', '.mjs', '.json'],
  },
  images: { unoptimized: true },
  // Never bake a real backend into the public bundle, whatever `.env*` holds locally.
  env: {
    NEXT_PUBLIC_SUPABASE_URL: '',
    NEXT_PUBLIC_SUPABASE_ANON_KEY: '',
  },
};

export default process.env.NEXT_PUBLIC_STATIC_DEMO === '1' ? staticDemoConfig : nextConfig;
