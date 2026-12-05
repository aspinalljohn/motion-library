// Renders QA contact sheets: for each graphic, 5 moments x every skin (rows = skins).
// Usage: node scripts/render-stills.mjs [--only a,b] [--frames 0.15,0.35,0.55,0.75,0.95]
import path from 'node:path';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {bundle} from '@remotion/bundler';
import {getCompositions, renderStill} from '@remotion/renderer';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > -1 ? process.argv[i + 1] : d; };
const only = arg('--only', '') ? arg('--only').split(',') : null;
const fracs = arg('--frames', '0.12,0.3,0.5,0.7,0.92').split(',').map(Number);
const {loadSkins} = await import('../tests/helpers.mjs');
const skins = await loadSkins();

// With --only, bundle an isolated entry holding just those graphics, so other
// graphics' work-in-progress cannot break this render.
let entryPoint = path.join(root, 'src/index.jsx');
if (only) {
  const ent = path.join(root, 'out/entries', `${only.join('_')}.jsx`);
  fs.mkdirSync(path.dirname(ent), {recursive: true});
  fs.writeFileSync(ent, [
    "import {registerRoot} from 'remotion';",
    "import {makeRoot} from '../../src/makeRoot.jsx';",
    ...only.map((s, i) => `import * as g${i} from '../../src/graphics/${s}/index.jsx';`),
    `registerRoot(makeRoot([${only.map((_, i) => `g${i}`).join(', ')}].map((m) => ({meta: m.meta, Graphic: m.default, Example: m.Example}))));`,
  ].join('\n'));
  entryPoint = ent;
}
const serveUrl = await bundle({entryPoint, publicDir: path.join(root, 'public')});
const comps = await getCompositions(serveUrl);
const slugs = [...new Set(comps.map((c) => c.id.split('--')[0]))];
for (const slug of slugs) {
  const out = path.join(root, 'out/stills', slug);
  fs.rmSync(out, {recursive: true, force: true});
  fs.mkdirSync(out, {recursive: true});
  let n = 0;
  for (const skin of skins) {
    const composition = comps.find((c) => c.id === `${slug}--${skin}`);
    for (const f of fracs) {
      n += 1;
      await renderStill({composition, serveUrl, frame: Math.min(composition.durationInFrames - 1, Math.round(f * composition.durationInFrames)), output: path.join(out, `${String(n).padStart(2, '0')}.png`), scale: 0.25});
    }
  }
  const sheet = path.join(root, 'out/stills', `${slug}.png`);
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', path.join(out, '%02d.png'), '-vf', `tile=${fracs.length}x${skins.length}:padding=4`, '-frames:v', '1', sheet]);
  console.log(`sheet: ${sheet}`);
}
