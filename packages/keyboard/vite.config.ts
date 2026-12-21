import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, normalizePath } from 'vite';

const version: string = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version;

export default defineConfig(({ mode }) => {
  const vectorOnly = mode === 'standalone-vector';
  const minified = mode === 'standalone-min' || vectorOnly;
  const standalone = mode === 'standalone' || minified;
  const assetDirectory = new URL('./src/ivory/ivory-assets/', import.meta.url);
  const loader = normalizePath(fileURLToPath(new URL('./src/ivory/bundled-assets.ts', import.meta.url)));
  const inlineLoader = normalizePath(fileURLToPath(new URL('./src/ivory/asset-url-inline.ts', import.meta.url)));
  const inlineIvory = standalone ? Object.fromEntries(readdirSync(assetDirectory)
    .filter(name => name.endsWith('.png') && !(vectorOnly && name.endsWith('-atlas.png')))
    .sort()
    .map(name => [name, `data:image/png;base64,${readFileSync(new URL(name, assetDirectory)).toString('base64')}`])) : undefined;
  return {
    base: './',
    plugins: standalone ? [{
      name: 'pianorealm-inline-ivory',
      enforce: 'pre',
      resolveId(source, importer) {
        if (source === './asset-url.js' && importer === loader) return inlineLoader;
      },
    }] : [],
    define: {
      __PIANOREALM_IVORY_VECTOR_ONLY__: JSON.stringify(vectorOnly),
      ...(standalone ? {
        __PIANOREALM_KEYBOARD_VERSION__: JSON.stringify(version),
        __PIANOREALM_IVORY_PNGS__: JSON.stringify(inlineIvory),
      } : {}),
    },
    build: {
      target: 'es2022',
      lib: {
        entry: standalone ? 'src/standalone.ts' : 'src/index.ts',
        name: 'PianorealmKeyboard', // Vite requires a name for IIFE output; the entry has no exports.
        formats: [standalone ? 'iife' : 'es'],
        fileName: () => standalone
          ? `pianorealm-keyboard${vectorOnly ? '.ivory-vector' : ''}.umd${minified ? '.min' : ''}.js`
          : 'pianorealm-keyboard.esm.js',
      },
      ...(standalone ? { minify: minified } : {}),
      emptyOutDir: !standalone,
      sourcemap: true,
    },
  };
});
