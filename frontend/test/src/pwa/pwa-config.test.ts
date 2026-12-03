import { assertEquals, assertMatch } from "jsr:@std/assert";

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
  const html = await readProjectFile("index.html");
  const manifest = JSON.parse(await readProjectFile("public/manifest.webmanifest"));
  const tauri = JSON.parse(await readProjectFile("../src-tauri/tauri.conf.json"));

  assertMatch(html, /rel="icon"[^>]+href="\/favicon\.svg"/);
  assertEquals(manifest.icons.every((icon: { src: string }) => icon.src === "/favicon.svg"), true);
  assertEquals(tauri.bundle.icon.includes("icons/icon.ico"), true);
});

Deno.test("PWA config precaches the app shell without silently precaching the media library", async () => {
  const config = await readProjectFile("vite.config.ts");

  assertMatch(config, /vite-plugin-pwa/);
  assertMatch(config, /strategies:\s*['"]injectManifest['"]/);
  assertEquals(
    config.includes("globIgnores: ['assets/**/*.{avif,gif,jpeg,jpg,mp3,mp4,ogg,png,wav,webm,webp}']"),
    true,
  );
  assertEquals(config.includes("globIgnores: ['assets/**']"), false);
  assertMatch(config, /filename:\s*['"]sw\.ts['"]/);
  assertMatch(config, /devOptions:\s*\{[\s\S]*enabled:\s*true/);
  assertMatch(config, /devOptions:\s*\{[\s\S]*type:\s*['"]module['"]/);
  assertMatch(config, /configureServer/);
  assertMatch(config, /free-play-media-manifest\.json/);
});

Deno.test("PWA manifest icons exist in public assets", async () => {
  for (const path of ["public/favicon.svg", "public/icons/mathventure-192.svg", "public/icons/mathventure-512.svg"]) {
    const stat = await Deno.stat(new URL(`../../../${path}`, import.meta.url));
    assertEquals(stat.isFile, true);
  }
});

Deno.test("PWA config precaches the SQLite WASM runtime asset", async () => {
  const config = await readProjectFile("vite.config.ts");
  assertMatch(config, /globPatterns:[\s\S]*wasm/);
});

Deno.test("Next.js exports a static client shell and keeps arbitrary URLs on the client router", async () => {
  const config = await readProjectFile("next.config.ts");
  const shell = await readProjectFile("src/app/layout.page.tsx");
  const route = await readProjectFile("src/app/next-client-app.tsx");

  assertMatch(config, /output:\s*['"]export['"]/);
  assertMatch(config, /distDir:\s*['"]out['"]/);
  assertMatch(config, /pageExtensions/);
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
  const pwaBuilder = await readProjectFile("scripts/build-next-pwa.mjs");

  assertMatch(buildScript, /generate-next-assets/);
  assertMatch(buildScript, /next build/);
  assertMatch(buildScript, /build-next-pwa/);
  assertMatch(pwaBuilder, /injectManifest/);
  assertMatch(pwaBuilder, /globDirectory/);
  assertMatch(pwaBuilder, /assets\/\*\*/);
  assertMatch(pwaBuilder, /wasm/);
});

Deno.test("Vite does not prebundle the SQLite WASM package during development", async () => {
  const config = await readProjectFile("vite.config.ts");

  assertMatch(config, /optimizeDeps:\s*\{[\s\S]*exclude:\s*\[[\s\S]*['"]@sqlite\.org\/sqlite-wasm['"]/);
});

Deno.test("browser SQLite receives cross-origin isolation headers in Vite and Netlify", async () => {
  const viteConfig = await readProjectFile("vite.config.ts");
  const netlifyConfig = await readProjectFile("../netlify.toml");

  assertMatch(viteConfig, /Cross-Origin-Opener-Policy['"]?\s*:\s*['"]same-origin['"]/);
  assertMatch(viteConfig, /Cross-Origin-Embedder-Policy['"]?\s*:\s*['"]require-corp['"]/);
  assertMatch(netlifyConfig, /Cross-Origin-Opener-Policy\s*=\s*['"]same-origin['"]/);
  assertMatch(netlifyConfig, /Cross-Origin-Embedder-Policy\s*=\s*['"]require-corp['"]/);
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
  const main = await readProjectFile("src/main.tsx");
  const hook = await readProjectFile("src/hooks/usePwaInstall.ts");

  assertMatch(main, /virtual:pwa-register/);
  assertMatch(main, /registerSW\(\{[\s\S]*immediate:\s*true/);
  assertMatch(main, /import\.meta\.env\.DEV/);
  assertMatch(main, /getRegistrations/);
  assertMatch(main, /unregister/);
  assertMatch(hook, /usePwaInstall/);
});

Deno.test("Windows Tauri configuration points at the static frontend and SQL capability", async () => {
  const config = JSON.parse(await readProjectFile("../src-tauri/tauri.conf.json"));
  const capabilities = JSON.parse(await readProjectFile("../src-tauri/capabilities/default.json"));

  assertEquals(config.build.frontendDist, "../frontend/dist");
  assertEquals(config.build.devUrl, "http://localhost:5173");
  assertMatch(config.build.beforeDevCommand, /npm run dev/);
  assertMatch(config.build.beforeBuildCommand, /npm run build/);
  assertEquals(config.bundle.targets, ["nsis"]);
  assertEquals(capabilities.permissions.includes("sql:default"), true);
});
