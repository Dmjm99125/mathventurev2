import path from 'path';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { collectFreePlayMediaManifest } from './scripts/generate-free-play-media-manifest';

function freePlayMediaManifestPlugin() {
  return {
    name: 'mathventure-free-play-media-manifest',
    async generateBundle() {
      const manifest = await collectFreePlayMediaManifest(path.resolve(import.meta.dirname, 'public/assets'));
      this.emitFile({
        type: 'asset' as const,
        fileName: 'free-play-media-manifest.json',
        source: JSON.stringify(manifest, null, 2),
      });
    },
    configureServer(server) {
      let manifestPromise: ReturnType<typeof collectFreePlayMediaManifest> | null = null;
      server.middlewares.use((request, response, next) => {
        if (request.url?.split('?')[0] !== '/free-play-media-manifest.json') {
          next();
          return;
        }

        manifestPromise ??= collectFreePlayMediaManifest(path.resolve(import.meta.dirname, 'public/assets'));
        void manifestPromise
          .then((manifest) => {
            response.statusCode = 200;
            response.setHeader('Content-Type', 'application/json; charset=utf-8');
            response.end(JSON.stringify(manifest, null, 2));
          })
          .catch(next);
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const envDir = path.resolve(import.meta.dirname);
  const rootEnvDir = path.resolve(import.meta.dirname, '..');
  // frontend/.env is primary; a repo-root .env is a fallback for VITE_* values.
  const frontendViteEnv = loadEnv(mode, envDir, 'VITE_');
  const rootOnlyDefines = Object.fromEntries(
    Object.entries(loadEnv(mode, rootEnvDir, 'VITE_'))
      .filter(([key]) => !(key in frontendViteEnv))
      .map(([key, value]) => [`import.meta.env.${key}`, JSON.stringify(value)]),
  );
  const env = { ...loadEnv(mode, rootEnvDir, ''), ...loadEnv(mode, envDir, '') };
  const isTauriBuild = Boolean(process.env.TAURI_ENV_PLATFORM || env.TAURI_ENV_PLATFORM);
  const port = Number(env.PORT || '5173');
  const basePath = isTauriBuild ? './' : env.BASE_PATH || '/';
  const sqliteIsolationHeaders = {
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Embedder-Policy': 'require-corp',
  };
  
  return {
    base: basePath,
    plugins: [
      react(),
      tailwindcss(),
      freePlayMediaManifestPlugin(),
      VitePWA({
        disable: isTauriBuild,
        strategies: 'injectManifest',
        srcDir: 'src/pwa',
        filename: 'sw.ts',
        registerType: 'prompt',
        manifest: false,
        devOptions: {
          enabled: true,
          type: 'module',
        },
        injectManifest: {
          globPatterns: ['**/*.{html,js,css,svg,ico,webmanifest,json,wasm}'],
          globIgnores: ['assets/**/*.{avif,gif,jpeg,jpg,mp3,mp4,ogg,png,wav,webm,webp}'],
          maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, 'src'),
        '@app': path.resolve(import.meta.dirname, 'src/app'),
        '@content': path.resolve(import.meta.dirname, 'src/content'),
        '@features': path.resolve(import.meta.dirname, 'src/features'),
        '@infrastructure': path.resolve(import.meta.dirname, 'src/infrastructure'),
        '@shared': path.resolve(import.meta.dirname, 'src/shared'),
      },
      dedupe: ['react', 'react-dom'],
    },
    optimizeDeps: {
      exclude: ['@sqlite.org/sqlite-wasm'],
    },
    root: path.resolve(import.meta.dirname),
    envDir,
    define: {
      ...rootOnlyDefines,
      'process.env.NEXT_PUBLIC_SUPABASE_URL': JSON.stringify(env.VITE_SUPABASE_URL ?? ''),
      'process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY': JSON.stringify(env.VITE_SUPABASE_ANON_KEY ?? ''),
      'process.env.NEXT_PUBLIC_BASE_PATH': JSON.stringify(isTauriBuild ? '' : env.BASE_PATH || '/'),
    },
    build: {
      outDir: path.resolve(import.meta.dirname, 'dist'),
      emptyOutDir: true,
      target: 'chrome105',
    },
    clearScreen: false,
    server: {
      port,
      strictPort: true,
      host: '0.0.0.0',
      allowedHosts: true,
      fs: {
        strict: true,
      },
      watch: {
        ignored: ['**/src-tauri/**'],
      },
      headers: sqliteIsolationHeaders,
    },
    preview: {
      port,
      host: '0.0.0.0',
      allowedHosts: true,
      headers: sqliteIsolationHeaders,
    },
  };
});
