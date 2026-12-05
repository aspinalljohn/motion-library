// Your brand skins live here. The library ships with one skin, Studio.
// Add a skin below and every graphic renders in it: graphics read colours,
// fonts, corners and shadows only from the theme object.
//
// 1. Copy the example into BRAND_THEMES and uncomment it.
// 2. Drop your font files in public/fonts and add @font-face rules to brandFontFaces.
// 3. List the fonts in BRAND_FONT_LOADS so renders wait for them.
// 4. Optional: give scene graphics a custom ground in BRAND_BACKGROUNDS.
// Then run `npm run catalog` and `npm run studio`: every graphic now has a <slug>--<your-id> composition.
// eslint-disable-next-line no-unused-vars
import {AbsoluteFill} from 'remotion';

export const BRAND_THEMES = {
  // midnight: {
  //   id: 'midnight',
  //   name: 'Midnight',
  //   colors: {
  //     bg: '#0a0f1f', bg2: '#121a33', surface: '#18213d', surface2: '#24305a',
  //     text: '#eef2ff', textMuted: '#a5b0d6', textDim: '#6b7699',
  //     accent: '#5b8cff', accent2: '#9fd0ff', onAccent: '#ffffff',
  //     positive: '#4ade80', negative: '#f87171', warning: '#fbbf24', line: 'rgba(255,255,255,.12)',
  //     // Light fills for tiles and cards (dark text sits on top).
  //     tints: ['#a9c1ff', '#9fd0ff', '#c9b8ff', '#a8e6c1', '#ffd59e'],
  //   },
  //   fonts: {
  //     display: {fontFamily: '"ML Inter", Inter, sans-serif', fontWeight: 800, letterSpacing: '-0.025em'},
  //     body: {fontFamily: '"ML Inter", Inter, sans-serif', fontWeight: 500},
  //     label: {fontFamily: '"ML Inter", Inter, sans-serif', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.12em'},
  //   },
  //   radius: {card: 14, pill: 999, small: 8},
  //   shadow: '0 24px 64px rgba(0,0,0,.45)',
  //   glow: () => 'none',          // or (c) => `0 0 12px ${c}` for neon text
  //   hairline: 1,
  //   displayWidth: 1,             // >1 if your display font sets wider than Inter
  //   neutral: false,              // true = greyscale tints, accent for emphasis only
  // },
};

// @font-face rules for your fonts. staticFile() resolves paths in public/.
export const brandFontFaces = (staticFile) => `
`;
// Example:
// @font-face{font-family:"ML MyFont";src:url('${staticFile('fonts/my-font.woff2')}') format('woff2');font-weight:100 900}

// Fonts each skin must load before a frame renders, keyed by skin id.
export const BRAND_FONT_LOADS = {
  // midnight: ['800 40px "ML Inter"', '500 20px "ML Inter"'],
};

// Optional full-frame grounds for scene graphics, keyed by skin id.
// Receives the skin's colours. Skins without one get the Studio radial ground.
export const BRAND_BACKGROUNDS = {
  // midnight: (c) => <AbsoluteFill style={{background: `linear-gradient(180deg, ${c.bg2}, ${c.bg})`}} />,
};
