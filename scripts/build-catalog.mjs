// Writes catalog.json: the index AI edit skills read to choose graphics.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {root, loadRegistry, loadSkins} from '../tests/helpers.mjs';

execFileSync('node', [path.join(root, 'scripts/build-registry.mjs')], {stdio: 'inherit'});
const {graphics} = await loadRegistry();
const skins = await loadSkins();
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const home = pkg.config?.home || 'path/to/motion-library';
const catalog = {
  name: 'Motion Graphics Library',
  version: pkg.version,
  generated: new Date().toISOString().slice(0, 10),
  repo: pkg.repository?.url || home,
  fps: 30,
  size: [1920, 1080],
  skins,
  kinds: {
    overlay: 'Transparent. Composite over footage in a Sequence.',
    scene: 'Full frame. Owns its background. Cut to it like a shot.',
    wrapper: 'Takes footage as props (children, from/to, screen/face) and transforms it. Use in place of the raw footage.',
  },
  install: `node ${home}/scripts/install.mjs <remotion-project-dir> <slug> [slug...]  →  import X from "./motion-library/graphics/<slug>/index.jsx"`,
  usage: 'Mount <ThemeFonts theme="<skin>"/> once in the composition root (from ./motion-library/themes/index.jsx). Pass theme="<skin>" to every graphic. Place each graphic in a <Sequence from durationInFrames>; timings scale to shorter sequences.',
  graphics: graphics.map(({meta: m}) => ({
    slug: m.slug, name: m.name, category: m.category, kind: m.kind,
    purpose: m.purpose, whenToUse: m.whenToUse, avoid: m.avoid || '',
    defaultDurationInFrames: m.durationInFrames, defaultSeconds: +(m.durationInFrames / 30).toFixed(2),
    import: `./motion-library/graphics/${m.slug}/index.jsx`,
    props: m.props,
    sources: m.sources.map((s) => {
      const entry = {...s};
      if (/^[A-Za-z0-9_-]{11}$/.test(s.videoId)) {
        entry.url = `https://youtu.be/${s.videoId}?t=${Math.floor(s.seconds)}`;
      }
      return entry;
    }),
  })),
};
fs.writeFileSync(path.join(root, 'catalog.json'), JSON.stringify(catalog, null, 2) + '\n');
console.log(`catalog.json: ${catalog.graphics.length} graphics`);
