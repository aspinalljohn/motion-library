// Copies the library into a Remotion project (e.g. an edit run's render dir).
// Usage: node scripts/install.mjs <project-dir> [slug ...]   (no slugs = all)
// Result: <dir>/src/motion-library/{core,themes,graphics/<slug>} and <dir>/public/fonts/*
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [dirArg, ...slugArgs] = process.argv.slice(2);
if (!dirArg) { console.error('usage: install.mjs <project-dir> [slug ...]'); process.exit(1); }
const dir = path.resolve(dirArg);
const all = fs.readdirSync(path.join(root, 'src/graphics')).filter((d) => fs.existsSync(path.join(root, 'src/graphics', d, 'index.jsx')));
const slugs = slugArgs.length ? slugArgs : all;
const unknown = slugs.filter((s) => !all.includes(s));
if (unknown.length) { console.error(`unknown graphic(s): ${unknown.join(', ')}`); process.exit(1); }

const dest = path.join(dir, 'src/motion-library');
const copy = (from, to) => fs.cpSync(from, to, {recursive: true, force: true});
copy(path.join(root, 'src/core'), path.join(dest, 'core'));
copy(path.join(root, 'src/themes'), path.join(dest, 'themes'));
for (const s of slugs) copy(path.join(root, 'src/graphics', s), path.join(dest, 'graphics', s));
fs.mkdirSync(path.join(dir, 'public/fonts'), {recursive: true});
for (const f of fs.readdirSync(path.join(root, 'public/fonts'))) copy(path.join(root, 'public/fonts', f), path.join(dir, 'public/fonts', f));
console.log(`installed ${slugs.length} graphic(s) into ${dest}`);
