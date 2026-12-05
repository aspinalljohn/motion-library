# Contributing

New graphics, fixes and skins are welcome. Here's how to get one merged.

## Add a graphic

1. Create `src/graphics/<slug>/index.jsx`. Copy a graphic of the same kind (scene, overlay or wrapper) as your starting point.
2. Export three things:
   - `meta`: `slug`, `name`, `category`, `kind`, `purpose`, `whenToUse`, `avoid`, `durationInFrames`, `props` (each with `name`, `type`, `default`, `description`) and `sources` (where you saw the technique: `creator`, `videoId`, `t`, `seconds`, `note`).
   - `default`: the component.
   - `Example`: the component with realistic demo props, used by Studio, the library page and the render test.
3. Run `npm run catalog` to regenerate the registry and `catalog.json`.
4. Run `npm test`, then `npm run stills -- --only <slug>` and look at the contact sheet in `out/stills/<slug>/`.
5. Open a pull request with a still or a short clip of it rendering.

## The rules

- **Read everything from the theme.** Colours from `theme.colors`, type from `font(theme, role)`, corners from `theme.radius`, shadows from `theme.shadow`. No hard-coded hex values, font names or skin ids. If a graphic only looks right in one skin, it isn't done.
- **Timings scale.** Use `useT()` and `useDur()` from `src/core/motion.js` so the graphic still works when someone puts it in a shorter `Sequence`.
- **No third-party assets.** No footage, logos, artwork, music or fonts you don't have the right to redistribute. Rebuild the technique, don't copy the material.
- **Credit the source** in `meta.sources`.
- **Write `whenToUse` and `avoid` for an editor in a hurry.** They feed `catalog.json`, which AI edit agents read to choose graphics.

## Add a skin

Put it in `src/themes/brands.jsx` (there's a commented example). Skins for public brands you don't own won't be merged; keep those in your fork.

## Bugs and requests

Use the issue templates. For a request, link the video and timestamp where you saw the graphic.
