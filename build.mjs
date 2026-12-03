import { build } from 'esbuild';
import { copyFile, readFile } from 'node:fs/promises';

const license = await readFile('LICENSE', 'utf8');

await build({
  entryPoints: { main: 'main.ts' },
  bundle: true,
  platform: 'node',
  target: 'es2022',
  external: ['obsidian', 'electron'],
  outdir: 'dist',
  banner: { js: `/*\n${license.trim()}\n*/` },
});

await Promise.all(['manifest.json', 'styles.css'].map(name => copyFile(name, `dist/${name}`)));
