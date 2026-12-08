import { access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { preview } from 'vite';
import { decideExportAssetRequest } from '../src/lib/hosting/exportAssetGuard.ts';

const frontendRoot = fileURLToPath(new URL('../', import.meta.url));
const exportDirectory = path.join(frontendRoot, 'out');

export async function createNextExportPreview({
  host = '0.0.0.0',
  port = Number(process.env.PORT ?? 4173),
  strictPort = true,
} = {}) {
  await access(path.join(exportDirectory, 'index.html'));

  return preview({
    configFile: false,
    root: frontendRoot,
    appType: 'spa',
    build: { outDir: 'out' },
    plugins: [{
      name: 'mathventure-export-asset-not-found',
      configurePreviewServer(server) {
        server.middlewares.use((request, response, next) => {
          const decision = decideExportAssetRequest(request.url ?? '/', exportDirectory);
          if (decision === 'shell' || decision === 'asset') return next();
          response.statusCode = decision === 'bad-request' ? 400 : 404;
          response.end(decision === 'bad-request' ? 'Invalid path.' : 'Not found.');
        });
      },
    }],
    preview: {
      host,
      port,
      strictPort,
      headers: {
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Embedder-Policy': 'require-corp',
      },
    },
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const server = await createNextExportPreview();
  server.printUrls();
}
