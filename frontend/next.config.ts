import type { NextConfig } from 'next';
import path from 'node:path';
import { loadEnv } from 'vite';

const mode = process.env.NODE_ENV ?? 'production';
const rootEnv = loadEnv(mode, path.resolve(process.cwd(), '..'), '');
const frontendEnv = loadEnv(mode, process.cwd(), '');
const env = { ...rootEnv, ...frontendEnv, ...process.env };
const isTauriBuild = Boolean(process.env.TAURI_ENV_PLATFORM || env.TAURI_ENV_PLATFORM);

const nextConfig: NextConfig = {
  output: 'export',
  distDir: 'out',
  trailingSlash: true,
  pageExtensions: ['page.tsx', 'page.ts', 'page.jsx', 'page.js'],
  images: { unoptimized: true },
  poweredByHeader: false,
  turbopack: { root: process.cwd() },
  outputFileTracingRoot: process.cwd(),
  env: {
    NEXT_PUBLIC_SUPABASE_URL: env.VITE_SUPABASE_URL ?? '',
    NEXT_PUBLIC_SUPABASE_ANON_KEY: env.VITE_SUPABASE_ANON_KEY ?? '',
    NEXT_PUBLIC_BASE_PATH: isTauriBuild ? '' : env.BASE_PATH || '/',
  },
};

export default nextConfig;
