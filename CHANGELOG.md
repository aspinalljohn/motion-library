# Changelog

## 1.0.1 (2026-12-05)

- Live library site: https://open-motion-library.vercel.app
- Library page: Star on GitHub button; skin switcher hidden when only one skin exists.
- `npm run build` also publishes `catalog.json` with the site.
- `vercel.json` so the repo deploys to Vercel as is.

## 1.0.0 (2026-12-05)

First public release.

- 122 graphics: 77 scenes, 27 overlays, 18 wrappers across 10 categories.
- Studio skin, plus a template for adding your own skins in `src/themes/brands.jsx`.
- `catalog.json` index for AI edit agents.
- `scripts/install.mjs` to copy chosen graphics into any Remotion project.
- Library page (`npm run dev`) to browse, filter and preview every graphic.
