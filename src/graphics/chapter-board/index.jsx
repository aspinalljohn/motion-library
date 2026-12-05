import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, useFps, useTimeScale, ramp, springAt, easeInOut, clamp01} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderLogo, PlaceholderFace} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'chapter-board',
  name: 'Chapter Board',
  category: 'Chapters & structure',
  kind: 'scene',
  purpose: 'A grid of chapter tiles that doubles as a progress map. Finished chapters stay lit in their own colour, the next one is outlined with a hint of what it covers, then flips over to reveal its name.',
  whenToUse: 'Between chapters of a "9 ways / 6 things" video. Use mode "preview" while you tease what is next ("this one is about hardware..."), "reveal" when you name it, and "recap" at the end when you say "so those are the nine".',
  avoid: 'More than 12 tiles, or chapter names longer than a short phrase. Do not show it after every short segment; it is a between-chapter beat.',
  durationInFrames: 180,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'title', type: 'string', default: "''", description: 'Small board heading, top-left.'},
    {name: 'tiles', type: '{label: string, logos?: (number | src | ReactNode)[], tint?: string}[]', default: '[]', description: 'Chapters in order. logos: 1-3 hints shown while previewing (a number picks a placeholder logo). tint overrides the theme-derived colour.'},
    {name: 'activeIndex', type: 'number', default: '0', description: 'Chapter being previewed / revealed. Tiles before it render as done (lit).'},
    {name: 'mode', type: "'preview' | 'reveal' | 'recap'", default: "'reveal'", description: 'preview: outline + logos, label hidden. reveal: preview, then flips to the lit tile. recap: every tile lights up together.'},
    {name: 'columns', type: 'number', default: 'auto (2 / 3 / 4)', description: 'Grid columns. Auto picks 2 for up to 4 tiles, 3 up to 9, then 4.'},
  ],
  sources: [
    {creator: 'Riley Brown', videoId: 'bkPkPmwCaU0', t: '0:32', seconds: 32, note: '3x3 pastel chapter board: done tiles coloured, upcoming tile outlined with tool logos, flips to colour on reveal.'},
    {creator: 'Riley Brown', videoId: 'bkPkPmwCaU0', t: '36:10', seconds: 2170, note: 'Recap: whole grid fades in dim, all nine tiles brighten at once.'},
  ],
};

// Per-tile colour derived from the theme accent: hue-rotated pastels. Skins
// with neutral tints step through greys and keep the accent for emphasis.
const tileTint = (theme, i, n) => {
  const c = theme.colors;
  return c.tints[i % c.tints.length];
};

// Grid geometry shared by the board (and mirrored in chapter-hero-bullets).
const boardLayout = (n, columns, W = 1920, H = 1080) => {
  const cols = columns || (n <= 4 ? 2 : n <= 9 ? 3 : 4);
  const rows = Math.max(1, Math.ceil(n / cols));
  const gap = W * 0.0135;
  const area = {x: W * 0.07, y: H * 0.22, w: W * 0.86, h: H * 0.53};
  const aspect = 2.75;
  let tw = (area.w - gap * (cols - 1)) / cols;
  let th = (area.h - gap * (rows - 1)) / rows;
  if (tw / th > aspect) tw = th * aspect;
  else th = tw / aspect;
  const gw = cols * tw + gap * (cols - 1);
  const x0 = (W - gw) / 2;
  const y0 = area.y;
  return {cols, rows, tw, th, gap, x0, y0, gw, rect: (i) => ({x: x0 + (i % cols) * (tw + gap), y: y0 + Math.floor(i / cols) * (th + gap), w: tw, h: th})};
};

const Logo = ({item, size}) => {
  if (typeof item === 'number') return <PlaceholderLogo index={item} size={size} />;
  return <div style={{width: size, height: size, position: 'relative', overflow: 'hidden'}}><Media src={item} fit="contain" /></div>;
};

const pad2 = (i) => String(i + 1).padStart(2, '0');

// Locked / preview face: dark surface, number, outline + logos when previewing.
function BackFace({theme, i, w, h, outline, logos, logoIn}) {
  const c = theme.colors;
  const size = Math.min(h * 0.36, 72);
  return (
    <div style={{position: 'absolute', inset: 0, borderRadius: theme.radius.small, background: c.surface, overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, borderRadius: theme.radius.small, border: `${theme.hairline}px solid ${c.line}`}} />
      <div style={{position: 'absolute', inset: 0, borderRadius: theme.radius.small, border: `2px solid ${c.text}`, opacity: outline, boxShadow: outline > 0 && theme.glow(c.text) !== 'none' ? `0 0 22px ${c.accent2}` : 'none'}} />
      <div style={font(theme, 'label', {position: 'absolute', left: w * 0.06, top: h * 0.12, fontSize: Math.max(14, h * 0.11), color: outline > 0.5 ? c.accent : c.textDim, letterSpacing: '0.06em', textTransform: 'none'})}>{pad2(i)}</div>
      <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: size * 0.32}}>
        {(logos || []).slice(0, 3).map((item, k) => {
          const p = logoIn[k] || 0;
          return (
            <div key={k} style={{opacity: clamp01(p * 1.5), transform: `scale(${0.4 + 0.6 * p})`}}>
              <Logo item={item} size={size} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Lit face: tint fill, number, label.
function FrontFace({theme, i, w, h, tint, label, labelIn = 1, ring = 0}) {
  const c = theme.colors;
  const fs = Math.max(18, Math.min(h * 0.2, w * 0.072));
  return (
    <div style={{position: 'absolute', inset: 0, borderRadius: theme.radius.small, background: tint, overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, borderRadius: theme.radius.small, border: `2px solid ${c.text}`, opacity: ring}} />
      <div style={font(theme, 'label', {position: 'absolute', left: w * 0.06, top: h * 0.12, fontSize: Math.max(14, h * 0.11), color: c.bg, opacity: 0.62, letterSpacing: '0.06em', textTransform: 'none'})}>{pad2(i)}</div>
      <div style={font(theme, 'body', {
        position: 'absolute', left: w * 0.06, right: w * 0.06, bottom: h * 0.12,
        fontSize: fs, fontWeight: 700, lineHeight: 1.12, color: c.bg,
        display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 2, overflow: 'hidden',
        opacity: labelIn, transform: `translateY(${(1 - labelIn) * 10}px)`,
      })}>{label}</div>
    </div>
  );
}

export default function ChapterBoard({theme: th = 'studio', title = '', tiles = [], activeIndex = 0, mode = 'reveal', columns}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const s = useTimeScale(6);
  const {width: W, height: H} = useVideoConfig();
  const n = Math.max(1, tiles.length);
  const L = boardLayout(n, columns, W, H);
  const active = Math.max(0, Math.min(n - 1, activeIndex));

  // Timeline (design seconds, compressed in short Sequences).
  const boardIn = ramp(t, 0, s(0.35));
  const exit = ramp(t, dur - 0.4, 0.4, easeInOut);
  const outlineAt = s(0.55);
  const logosAt = s(0.75);
  const flipAt = s(2.1);
  const recapAt = s(1.0);

  const flip = mode === 'reveal' ? springAt(t, flipAt, {damping: 13, stiffness: 110, fps}) : 0;
  const recap = mode === 'recap' ? ramp(t, recapAt, s(0.35), easeInOut) : 0;
  const recapPop = mode === 'recap' ? springAt(t, recapAt, {damping: 10, stiffness: 170, fps}) : 0;
  const focusDim = mode === 'recap' ? 0 : 0.4 * ramp(t, s(0.35), s(0.3));

  const titleIn = ramp(t, 0.05, s(0.45));

  return (
    <AbsoluteFill style={{opacity: boardIn * (1 - exit), transform: `scale(${1 - exit * 0.025})`}}>
      <SceneBackground theme={theme} />
      {title && (
        <div style={font(theme, 'display', {
          position: 'absolute', left: L.x0, top: H * 0.115, width: L.gw,
          fontSize: Math.min(64, H * 0.06), lineHeight: 1.1, color: c.text,
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          opacity: titleIn * (mode === 'recap' ? 1 : 1 - focusDim * 0.5), transform: `translateY(${(1 - titleIn) * 14}px)`,
        })}>{title}</div>
      )}

      {tiles.map((tile, i) => {
        const r = L.rect(i);
        const appear = ramp(t, s(0.08 + i * 0.03), s(0.4));
        const tint = tile.tint || tileTint(theme, i, n);
        const done = i < active;
        const isActive = i === active && mode !== 'recap';
        let face;
        let dim = 0;
        let scale = 1;
        let rotate = 0;

        if (mode === 'recap') {
          dim = 0.62 * (1 - recap);
          scale = 1 + Math.max(0, recapPop - 1) * 0.25;
          face = <FrontFace theme={theme} i={i} w={r.w} h={r.h} tint={tint} label={tile.label} />;
        } else if (done) {
          dim = focusDim;
          face = <FrontFace theme={theme} i={i} w={r.w} h={r.h} tint={tint} label={tile.label} />;
        } else if (isActive) {
          const outline = ramp(t, outlineAt, s(0.25));
          const lift = springAt(t, outlineAt, {damping: 12, stiffness: 180, fps});
          scale = 1 + Math.max(0, lift - 1) * 0.3 + 0.025 * clamp01(lift);
          const logoIn = (tile.logos || []).map((_, k) => springAt(t, logosAt + k * s(0.1), {damping: 11, stiffness: 190, fps}));
          const angle = 180 * flip;
          rotate = angle < 90 ? angle : angle - 180;
          face = angle < 90 ? (
            <BackFace theme={theme} i={i} w={r.w} h={r.h} outline={outline} logos={tile.logos} logoIn={logoIn} />
          ) : (
            <FrontFace theme={theme} i={i} w={r.w} h={r.h} tint={tint} label={tile.label} labelIn={ramp(t, flipAt + s(0.15), s(0.3))} ring={1} />
          );
        } else {
          dim = focusDim * 0.6;
          face = <BackFace theme={theme} i={i} w={r.w} h={r.h} outline={0} logos={[]} logoIn={[]} />;
        }

        return (
          <div key={i} style={{position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h, perspective: r.w * 3, opacity: appear, zIndex: isActive ? 2 : 1}}>
            <div style={{
              position: 'absolute', inset: 0,
              transform: `translateY(${(1 - appear) * 14}px) rotateX(${rotate}deg) scale(${scale})`,
              boxShadow: isActive && theme.shadow !== 'none' ? theme.shadow : 'none', borderRadius: theme.radius.small,
            }}>
              {face}
              {dim > 0 && <div style={{position: 'absolute', inset: 0, borderRadius: theme.radius.small, background: c.bg, opacity: dim}} />}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
}

const SAMPLE = [
  {label: 'Edit videos with agents', logos: [0, 4]},
  {label: 'Run your own hardware', logos: [1]},
  {label: 'Agent-native apps', logos: [2, 5]},
  {label: 'Give agents real compute', logos: [3, 6, 1]},
  {label: 'Games for your audience', logos: [7]},
  {label: 'Let agents review each other’s work before it ships', logos: [2, 8]},
  {label: 'Build your own feed', logos: [5]},
  {label: 'Agents with job titles', logos: [0, 7]},
  {label: 'Give software away', logos: [4]},
];

export function Example({theme}) {
  const {width: W, height: H} = useVideoConfig();
  return (
    <AbsoluteFill>
      <ChapterBoard theme={theme} title="9 ways teams will use AI next year" tiles={SAMPLE} activeIndex={5} mode="reveal" />
      <div style={{position: 'absolute', right: W * 0.03, bottom: H * 0.04, width: W * 0.13, height: W * 0.13 * 0.75, overflow: 'hidden', borderRadius: resolveTheme(theme).radius.small}}>
        <PlaceholderFace />
      </div>
    </AbsoluteFill>
  );
}
