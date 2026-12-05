import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {root} from './helpers.mjs';

test('install copies core, themes, chosen graphics and fonts', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ml-install-'));
  execFileSync('node', [path.join(root, 'scripts/install.mjs'), dir, 'count-up-stat']);
  for (const f of ['src/motion-library/core/motion.js', 'src/motion-library/themes/index.jsx', 'src/motion-library/graphics/count-up-stat/index.jsx', 'public/fonts/inter-latin-400-normal.woff2']) {
    assert.ok(fs.existsSync(path.join(dir, f)), f);
  }
  assert.ok(!fs.existsSync(path.join(dir, 'src/motion-library/graphics/chapter-list-tracker')), 'only chosen graphics');
});

test('install rejects unknown slugs', () => {
  assert.throws(() => execFileSync('node', [path.join(root, 'scripts/install.mjs'), os.tmpdir(), 'nope'], {stdio: 'pipe'}));
});
