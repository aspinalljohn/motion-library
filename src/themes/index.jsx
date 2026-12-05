// Skins. Graphics read colours, fonts, corners and shadows ONLY from the
// theme object, so one component renders in every brand.
import React from 'react';
import {AbsoluteFill, staticFile, delayRender, continueRender} from 'remotion';
import {BRAND_THEMES, BRAND_BACKGROUNDS, BRAND_FONT_LOADS, brandFontFaces} from './brands.jsx';

const INTER = '"ML Inter", Inter, "Helvetica Neue", Arial, sans-serif';

const STUDIO = {
  studio: {
    id: 'studio',
    name: 'Studio',
    colors: {
      bg: '#0f1115', bg2: '#16181d', surface: '#1c1f26', surface2: '#272b35',
      text: '#f4f4f5', textMuted: '#a1a1aa', textDim: '#6b6f78',
      accent: '#ff6b4a', accent2: '#ffb199', onAccent: '#ffffff',
      positive: '#4ade80', negative: '#f87171', warning: '#fbbf24', line: 'rgba(255,255,255,.12)',
      // Light pastel fills for tiles/cards (dark text on top).
      tints: ['#ffb4a2', '#ffd59e', '#e3eea0', '#a8e6c1', '#9fd8e8', '#a9b8ff', '#c9a9ff', '#f3a6d8', '#ffc9b8'],
    },
    fonts: {
      display: {fontFamily: INTER, fontWeight: 800, letterSpacing: '-0.025em'},
      body: {fontFamily: INTER, fontWeight: 500, letterSpacing: '-0.005em'},
      label: {fontFamily: INTER, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.12em'},
    },
    radius: {card: 18, pill: 999, small: 10},
    shadow: '0 24px 64px rgba(0,0,0,.45)',
    glow: () => 'none',
    hairline: 1,
  },
};

// Studio first, then any brand skins from brands.jsx.
export const THEMES = {...STUDIO, ...BRAND_THEMES};

export const SKINS = Object.keys(THEMES);

export const resolveTheme = (theme) =>
  typeof theme === 'string' ? THEMES[theme] || THEMES.studio : theme || THEMES.studio;

const FONT_CSS = () => `
${[400, 500, 600, 700, 800, 900].map((w) => `@font-face{font-family:"ML Inter";src:url('${staticFile(`fonts/inter-latin-${w}-normal.woff2`)}') format('woff2');font-weight:${w}}`).join('\n')}
${brandFontFaces(staticFile)}
`;

const FAMILIES = {
  studio: ['800 40px "ML Inter"', '500 20px "ML Inter"'],
  ...BRAND_FONT_LOADS,
};

// Mount once per composition. Blocks the render until the skin's fonts load
// (a missing font file falls back to Inter instead of failing).
export function ThemeFonts({theme}) {
  const t = resolveTheme(theme);
  const [handle] = React.useState(() => delayRender(`fonts:${t.id}`, {timeoutInMilliseconds: 15000}));
  React.useEffect(() => {
    const done = () => continueRender(handle);
    Promise.all((FAMILIES[t.id] || []).map((f) => document.fonts.load(f).catch(() => null)))
      .then(done, done);
  }, [handle, t.id]);
  return <style>{FONT_CSS()}</style>;
}

// Full-frame branded ground for scene graphics.
export function SceneBackground({theme, children, dim = 0}) {
  const t = resolveTheme(theme);
  const c = t.colors;
  const layers = {
    studio: (
      <AbsoluteFill style={{background: `radial-gradient(ellipse 80% 70% at 50% 40%, ${c.bg2} 0%, ${c.bg} 70%)`}} />
    ),
  };
  return (
    <AbsoluteFill style={{backgroundColor: c.bg}}>
      {layers[t.id] || (BRAND_BACKGROUNDS[t.id] ? BRAND_BACKGROUNDS[t.id](c) : layers.studio)}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 75% 75% at 50% 48%, transparent 55%, rgba(0,0,0,.45) 100%)'}} />
      {dim > 0 && <AbsoluteFill style={{backgroundColor: `rgba(0,0,0,${dim})`}} />}
      {children}
    </AbsoluteFill>
  );
}

// Text style helpers so graphics stay terse.
export const font = (theme, role, extra = {}) => ({...resolveTheme(theme).fonts[role], ...extra});
