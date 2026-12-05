import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {root, loadRegistry} from './helpers.mjs';

const CATEGORIES = ['Chapters & structure', 'Data', 'Text & captions', 'Logos & icons', 'Cards & proof', 'Layouts', 'Annotations', 'Diagrams', 'Transitions', 'Ambient'];
const KINDS = ['overlay', 'scene', 'wrapper'];

execFileSync('node', [path.join(root, 'scripts/build-registry.mjs')]);
const {graphics} = await loadRegistry();
const folders = fs.readdirSync(path.join(root, 'src/graphics')).filter((d) => fs.existsSync(path.join(root, 'src/graphics', d, 'index.jsx')));

test('registry has every graphic folder', () => {
  assert.equal(graphics.length, folders.length);
});

for (const g of graphics) {
  test(`meta is complete: ${g.meta?.slug}`, () => {
    const m = g.meta;
    assert.ok(folders.includes(m.slug), 'slug matches a folder');
    assert.ok(m.name && m.purpose && m.whenToUse, 'name, purpose, whenToUse');
    assert.ok(CATEGORIES.includes(m.category), `category ${m.category}`);
    assert.ok(KINDS.includes(m.kind), `kind ${m.kind}`);
    assert.ok(Number.isInteger(m.durationInFrames) && m.durationInFrames >= 30, 'durationInFrames');
    assert.ok(Array.isArray(m.props) && m.props.every((p) => p.name && p.type && p.description), 'props documented');
    assert.ok(Array.isArray(m.sources) && m.sources.length >= 1 && m.sources.every((s) => s.videoId && Number.isFinite(s.seconds)), 'sources');
    assert.equal(typeof g.Graphic, 'function', 'default export');
    assert.equal(typeof g.Example, 'function', 'Example export');
  });
}

test('catalog.json matches registry (run npm run catalog)', {skip: !fs.existsSync(path.join(root, 'catalog.json'))}, () => {
  const cat = JSON.parse(fs.readFileSync(path.join(root, 'catalog.json'), 'utf8'));
  assert.deepEqual(cat.graphics.map((x) => x.slug).sort(), graphics.map((g) => g.meta.slug).sort());
});
