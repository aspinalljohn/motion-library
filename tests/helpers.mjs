import path from 'node:path';
import {build} from 'esbuild';
export const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
// Bundle the registry for Node so meta can be inspected without a browser.
export async function loadRegistry() {
  const outfile = path.join(root, 'out/test-registry.mjs');
  await build({
    entryPoints: [path.join(root, 'src/graphics/index.js')], bundle: true, format: 'esm', platform: 'node', outfile,
    jsx: 'automatic', loader: {'.js': 'jsx', '.jsx': 'jsx', '.css': 'empty'}, external: ['react', 'react-dom', 'remotion', '@remotion/*'], logLevel: 'error',
  });
  return import(`${outfile}?t=${Date.now()}`);
}
// Skin ids, in order (Studio first, then brands.jsx).
export async function loadSkins() {
  const outfile = path.join(root, 'out/test-themes.mjs');
  await build({
    entryPoints: [path.join(root, 'src/themes/index.jsx')], bundle: true, format: 'esm', platform: 'node', outfile,
    jsx: 'automatic', loader: {'.js': 'jsx', '.jsx': 'jsx'}, external: ['react', 'react-dom', 'remotion', '@remotion/*'], logLevel: 'error',
  });
  return (await import(`${outfile}?t=${Date.now()}`)).SKINS;
}
