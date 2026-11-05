// Bundles each entry as a classic script (content scripts cannot be ES modules) into dist/.
import { build } from 'esbuild';
import { cp, mkdir, rm } from 'node:fs/promises';

const out = 'dist';
await rm(out, { recursive: true, force: true });
await mkdir(`${out}/fonts`, { recursive: true });
await build({
  entryPoints: {
    content: 'src/content/index.ts',
    'service-worker': 'src/background/service-worker.ts',
    popup: 'src/popup/popup.ts',
  },
  bundle: true,
  format: 'iife',
  target: 'chrome120',
  outdir: out,
  logLevel: 'info',
});
await cp('manifest.json', `${out}/manifest.json`);
await cp('src/popup/popup.html', `${out}/popup.html`);
await cp('../web/node_modules/@fontsource-variable/oswald/files/oswald-latin-wght-normal.woff2', `${out}/fonts/oswald.woff2`);
console.log(`Load ${out}/ as an unpacked extension.`);
