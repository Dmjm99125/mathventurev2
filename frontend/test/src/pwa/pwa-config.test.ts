import { assert, assertEquals, assertMatch } from "jsr:@std/assert";

const root = new URL("../../../", import.meta.url);

async function readProjectFile(path: string) {
  return await Deno.readTextFile(new URL(path, root));
}

Deno.test("PWA manifest opens Free Play as an installable MathVenture app", async () => {
  const manifest = JSON.parse(await readProjectFile("public/manifest.webmanifest"));

  assertEquals(manifest.name, "MathVenture");
  assertEquals(manifest.display, "standalone");
  assertEquals(manifest.start_url, "/free-play");
  assertEquals(manifest.icons, [
    { src: "/favicon.svg", sizes: "192x192", type: "image/svg+xml" },
    { src: "/favicon.svg", sizes: "512x512", type: "image/svg+xml" },
  ]);
});

Deno.test("favicon is the canonical app icon source", async () => {
  const shell = await readProjectFile("src/app/layout.page.tsx");
  const manifest = JSON.parse(await readProjectFile("public/manifest.webmanifest"));
  const tauri = JSON.parse(await readProjectFile("../src-tauri/tauri.conf.json"));

  assertMatch(shell, /icons:\s*\{\s*icon:\s*['"]\/favicon\.svg['"]\s*\}/);
  assertEquals(manifest.icons.every((icon: { src: string }) => icon.src === "/favicon.svg"), true);
  assertEquals(tauri.bundle.icon.includes("icons/icon.ico"), true);
});

Deno.test("PWA config precaches the app shell without silently precaching the media library", async () => {
  const config = await readProjectFile("scripts/build-next-pwa.mjs");

  assertMatch(config, /injectManifest/);
  assertMatch(config, /globPatterns:[\s\S]*wasm/);
  assertMatch(config, /assets\/\*\*\/\*\./);
  assertMatch(config, /Required offline shell asset was not precached/);
  assertMatch(config, /Free Play media must remain in its separately managed cache/);
});

Deno.test("PWA manifest icons exist in public assets", async () => {
  for (const path of ["public/favicon.svg", "public/icons/mathventure-192.svg", "public/icons/mathventure-512.svg"]) {
    const stat = await Deno.stat(new URL(`../../../${path}`, import.meta.url));
    assertEquals(stat.isFile, true);
  }
});

Deno.test("PWA config precaches the SQLite WASM runtime asset", async () => {
  const config = await readProjectFile("scripts/build-next-pwa.mjs");
  assertMatch(config, /wasm/);
  assertMatch(config, /SQLite WASM runtime is missing/);
});

Deno.test("Next.js exports a static client shell and keeps arbitrary URLs on the client router", async () => {
  const config = await readProjectFile("next.config.ts");
  const shell = await readProjectFile("src/app/layout.page.tsx");
  const route = await readProjectFile("src/app/next-client-app.tsx");

  assertMatch(config, /output:\s*['"]export['"]/);
  assertMatch(config, /pageExtensions/);
  assertMatch(config, /const isDevelopment = mode === 'development'/);
  assertMatch(config, /destination:\s*'\/'/);
  assertMatch(shell, /manifest:\s*['"]\/manifest\.webmanifest['"]/);
  assertMatch(route, /ssr:\s*false/);
  assertMatch(route, /\.\.\/App/);
});

Deno.test("Next and Vite expose the same public Supabase settings and preserve the configured base path", async () => {
  const nextConfig = await readProjectFile("next.config.ts");
  const viteConfig = await readProjectFile("vite.config.ts");
  const client = await readProjectFile("src/lib/supabase/client.ts");
  const providers = await readProjectFile("src/app/providers.tsx");

  assertMatch(nextConfig, /NEXT_PUBLIC_SUPABASE_URL/);
  assertMatch(nextConfig, /NEXT_PUBLIC_SUPABASE_ANON_KEY/);
  assertMatch(viteConfig, /NEXT_PUBLIC_SUPABASE_URL/);
  assertMatch(viteConfig, /NEXT_PUBLIC_SUPABASE_ANON_KEY/);
  assertMatch(client, /NEXT_PUBLIC_SUPABASE_URL/);
  assertMatch(client, /VITE_SUPABASE_URL/);
  assertMatch(providers, /NEXT_PUBLIC_BASE_PATH/);
});

Deno.test("Next build generates the media manifest and injects the service worker", async () => {
  const packageJson = JSON.parse(await readProjectFile("package.json"));
  const buildScript = packageJson.scripts["next:build"] as string;
  const exportVerificationScript = packageJson.scripts["verify:export"] as string;
  const pwaBuilder = await readProjectFile("scripts/build-next-pwa.mjs");
  const exportVerifier = await readProjectFile("scripts/verify-next-export.mjs");

  assertMatch(buildScript, /generate-next-assets/);
  assertMatch(buildScript, /next build/);
  assertMatch(buildScript, /build-next-pwa/);
  assertMatch(exportVerificationScript, /verify-next-export/);
  assertMatch(exportVerifier, /matchPrecache/);
  assertMatch(pwaBuilder, /injectManifest/);
  assertMatch(pwaBuilder, /globDirectory/);
  assertMatch(pwaBuilder, /assets\/\*\*/);
  assertMatch(pwaBuilder, /wasm/);
});

Deno.test("Vite does not prebundle the SQLite WASM package during development", async () => {
  const config = await readProjectFile("vite.config.ts");

  assertMatch(config, /optimizeDeps:\s*\{[\s\S]*exclude:\s*\[[\s\S]*['"]@sqlite\.org\/sqlite-wasm['"]/);
});

Deno.test("browser SQLite receives cross-origin isolation headers in Next development and Netlify", async () => {
  const nextConfig = await readProjectFile("next.config.ts");
  const netlifyConfig = await readProjectFile("../netlify.toml");
  const frontendNetlifyConfig = await readProjectFile("netlify.toml");

  assertMatch(nextConfig, /Cross-Origin-Opener-Policy['"]?,\s*value:\s*['"]same-origin['"]/);
  assertMatch(nextConfig, /Cross-Origin-Embedder-Policy['"]?,\s*value:\s*['"]require-corp['"]/);
  assertMatch(netlifyConfig, /Cross-Origin-Opener-Policy\s*=\s*['"]same-origin['"]/);
  assertMatch(netlifyConfig, /Cross-Origin-Embedder-Policy\s*=\s*['"]require-corp['"]/);
  for (const config of [netlifyConfig, frontendNetlifyConfig]) {
    assertMatch(config, /from = "\/_next\/\*"\s+to = "\/404\.html"\s+status = 404/);
    assertMatch(config, /from = "\/assets\/\*"\s+to = "\/404\.html"\s+status = 404/);
    assert(config.indexOf('from = "/_next/*"') < config.indexOf('from = "/*"'));
    assert(config.indexOf('from = "/assets/*"') < config.indexOf('from = "/*"'));
  }
});

Deno.test("Next export is the primary frontend build and serves from the generated output", async () => {
  const packageJson = JSON.parse(await readProjectFile("package.json"));
  const rootPackageJson = JSON.parse(await readProjectFile("../package.json"));
  const netlifyConfig = await readProjectFile("../netlify.toml");
  const staticServer = await readProjectFile("scripts/serve-next-export.mjs");

  assertMatch(packageJson.scripts.dev, /next:dev/);
  assertMatch(packageJson.scripts.build, /next:build/);
  assertMatch(packageJson.scripts.typecheck, /next typegen --webpack/);
  assertMatch(rootPackageJson.scripts.dev, /next:dev/);
  assertMatch(netlifyConfig, /publish\s*=\s*['"]out['"]/);
  assertMatch(staticServer, /exportDirectory/);
  assertMatch(staticServer, /outDir:\s*['"]out['"]/);
  assertMatch(staticServer, /Cross-Origin-Opener-Policy/);
  assertMatch(staticServer, /Cross-Origin-Embedder-Policy/);
});

Deno.test("build tooling and CI pipelines use the pinned Node.js release", async () => {
  const nodeVersion = (await readProjectFile("../.nvmrc")).trim();
  const netlifyConfig = await readProjectFile("../netlify.toml");
  const frontendNetlifyConfig = await readProjectFile("netlify.toml");
  const frontendCi = await readProjectFile("../.github/workflows/frontend.yml");
  const supabaseCi = await readProjectFile("../.github/workflows/supabase.yml");
  const windowsTauriCi = await readProjectFile("../.github/workflows/windows-tauri.yml");
  const workflowNames: string[] = [];

  for await (const entry of Deno.readDir(new URL("../.github/workflows", root))) {
    if (entry.isFile && entry.name.endsWith(".yml")) workflowNames.push(entry.name);
  }

  assertEquals(nodeVersion, "22.23.4");
  assertMatch(netlifyConfig, /NODE_VERSION\s*=\s*[\"']22\.23\.4[\"']/);
  assertMatch(frontendNetlifyConfig, /NODE_VERSION\s*=\s*[\"']22\.23\.4[\"']/);
  assertEquals(workflowNames.sort(), ["frontend.yml", "supabase.yml", "windows-tauri.yml"]);
  assertMatch(frontendCi, /node-version:\s*22\.23\.4/);
  assertMatch(frontendCi, /Test frontend with Deno/);
  assertMatch(frontendCi, /Test frontend with Vitest/);
  assertMatch(supabaseCi, /deno test/);
  assertMatch(windowsTauriCi, /node-version:\s*22\.23\.4/);
  assertMatch(windowsTauriCi, /cargo test/);
});

Deno.test("PWA worker has an app-shell precache entry point", async () => {
  const worker = await readProjectFile("src/pwa/sw.ts");

  assertMatch(worker, /precacheAndRoute/);
  assertMatch(worker, /self\.__WB_MANIFEST/);
  assertMatch(worker, /GET_MEDIA_STATUS/);
  assertMatch(worker, /checkForMediaUpdate/);
});

Deno.test("PWA worker resolves the revisioned app shell for offline navigation", async () => {
  const worker = await readProjectFile("src/pwa/sw.ts");

  assertMatch(worker, /matchPrecache/);
  assertMatch(worker, /matchPrecache\(['"]\/index\.html['"]\)/);
  assertEquals(worker.includes("caches.match('/index.html')"), false);
});

Deno.test("app startup registers the PWA service worker and exposes install state", async () => {
  const main = await readProjectFile("src/app/next-client-app.tsx");
  const registration = await readProjectFile("src/lib/pwa/registerServiceWorker.ts");
  const hook = await readProjectFile("src/hooks/usePwaInstall.ts");

  assertMatch(main, /registerPwaServiceWorker/);
  assertMatch(registration, /register\('\/sw\.js',\s*\{\s*scope:\s*'\/'\s*\}\)/);
  assertMatch(registration, /isTauri/);
  assertMatch(registration, /getRegistrations/);
  assertMatch(registration, /unregister/);
  assertMatch(hook, /usePwaInstall/);
});

Deno.test("Windows Tauri configuration points at the static frontend and SQL capability", async () => {
  const config = JSON.parse(await readProjectFile("../src-tauri/tauri.conf.json"));
  const capabilities = JSON.parse(await readProjectFile("../src-tauri/capabilities/default.json"));

  assertEquals(config.build.frontendDist, "../frontend/out");
  assertEquals(config.build.devUrl, "http://localhost:3000");
  assertMatch(config.build.beforeDevCommand, /npm run next:dev/);
  assertMatch(config.build.beforeBuildCommand, /npm run build/);
  assertEquals(config.bundle.targets, ["nsis"]);
  assertEquals(capabilities.permissions.includes("sql:default"), true);
});
