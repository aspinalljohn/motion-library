// Renders the middle frame of every graphic in every skin. Slow (a few minutes).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {bundle} from '@remotion/bundler';
import {getCompositions, renderStill} from '@remotion/renderer';
import {root} from './helpers.mjs';

const serveUrl = await bundle({entryPoint: path.join(root, 'src/index.jsx'), publicDir: path.join(root, 'public')});
const comps = await getCompositions(serveUrl);
const out = path.join(root, 'out/render-test');
fs.mkdirSync(out, {recursive: true});

for (const composition of comps) {
  test(`renders ${composition.id}`, async () => {
    const file = path.join(out, `${composition.id}.png`);
    await renderStill({composition, serveUrl, frame: Math.floor(composition.durationInFrames * 0.5), output: file, scale: 0.25});
    assert.ok(fs.statSync(file).size > 4000, 'frame is not blank');
  });
}
