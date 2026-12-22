import { build, preview } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('../../', import.meta.url));

export async function serve(outDir, port) {
  const server = await preview({ root: ROOT, configFile: false, logLevel: 'error', build: { outDir }, preview: { host: '127.0.0.1', port, strictPort: true } });
  return { origin: `http://127.0.0.1:${port}/`, close: () => new Promise(done => server.httpServer.close(done)) };
}

/** Builds the app with one line changed in memory. Files in src are never written. */
export async function buildMutant(defect, outDir) {
  let applied = 0;
  await build({
    root: ROOT, configFile: false, logLevel: 'error',
    build: { outDir, emptyOutDir: true },
    plugins: [{
      name: 'planted-defect', enforce: 'pre',
      transform(code, id) {
        if (!id.split('?')[0].endsWith(defect.file)) return null;
        const count = code.split(defect.find).length - 1;
        if (count !== 1) throw new Error(`Planted defect ${defect.id}: expected one match in ${defect.file}, found ${count}. Update defects.mjs.`);
        applied++;
        return { code: code.replace(defect.find, () => defect.replace), map: null };
      },
    }, react()],
  });
  if (!applied) throw new Error(`Planted defect ${defect.id}: ${defect.file} was not part of the build.`);
}
