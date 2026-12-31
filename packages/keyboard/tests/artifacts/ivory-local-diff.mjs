import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';
import { withOfflineChrome } from './offline-chrome.mjs';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { before: { type: 'string' }, region: { type: 'string' }, held: { type: 'string' } },
});
const [key, output] = positionals;
const names = ['C4', 'Cs4', 'D4', 'Ds4', 'E4', 'F4', 'Fs4', 'G4', 'Gs4', 'A4', 'As4', 'B4'];
const held = values.held?.split(',') ?? [];
if (positionals.length !== 2 || !names.includes(key) || held.some(k => !names.includes(k) || k === key)) {
  throw Error('Usage: node tests/artifacts/ivory-local-diff.mjs F4 NEW_DIRECTORY [--region x,y,w,h] [--held E4,G4] [--before saved-vector-keys.ts]');
}
if (values.region !== undefined && !/^\d+,\d+,\d+,\d+$/.test(values.region)) throw Error('Expected --region x,y,w,h');
const options = {
  key, note: 60 + names.indexOf(key), held: held.map(k => 60 + names.indexOf(k)),
  region: values.region?.split(',').map(Number), compare: values.before !== undefined,
};

// Build both drawings in one offline fixture. Only the previous key generator
// changes, with relative imports resolved as if it were still in src/ivory.
let loadedPrevious = false;
const previous = options.compare ? await readFile(values.before, 'utf8') : undefined;
await withOfflineChrome(async ({ directory, send, evaluate }) => {
  await build({
    mode: 'standalone', logLevel: 'error',
    plugins: [{
      name: 'previous-ivory-keys', enforce: 'pre',
      resolveId(source, importer) {
        if (previous !== undefined && importer?.endsWith('vector-artwork.ts?before') && source === './vector-keys.js') {
          return resolve('src/ivory/vector-keys.ts') + '?before';
        }
      },
      load(id) {
        if (id.endsWith('vector-keys.ts?before')) {
          loadedPrevious = true;
          return previous;
        }
      },
    }],
    build: {
      outDir: directory, emptyOutDir: false, sourcemap: false,
      lib: { entry: 'tests/artifacts/ivory-local-report.mjs', formats: ['iife'], fileName: () => 'report.js' },
    },
  });
  if (options.compare && !loadedPrevious) throw Error('Failed to include the saved key generator');
  const page = join(directory, 'report.html');
  await writeFile(page, '<!doctype html><meta charset="utf-8"><body><script src="report.js"></script>');
  await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: pathToFileURL(page).href });
  for (let i = 0; i < 100; i++) {
    if (await evaluate('typeof window.compareIvory === "function"')) break;
    await new Promise(done => setTimeout(done, 100));
  }
  const summary = await evaluate(`window.compareIvory(${JSON.stringify(options)})`);
  const html = await evaluate('document.documentElement.outerHTML');
  await mkdir(output);
  await writeFile(join(output, 'index.html'), '<!doctype html>' + html);
  await writeFile(join(output, 'scores.json'), JSON.stringify(summary, null, 2) + '\n');
  for (const { width, means, absolute, regression } of summary.renders) {
    console.log(key, width, 'RGB mean', means, 'peak', absolute.spots[0]?.value ?? 0,
      ...(regression ? ['largest increase', regression.spots[0]?.value ?? 0] : []));
  }
  console.log(pathToFileURL(resolve(output, 'index.html')).href);
});
