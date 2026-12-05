import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, useFps, useTimeScale, ramp, springAt, easeInOut, clamp01, lerp} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';
import {PlaceholderFace} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'chapter-hero-bullets',
  name: 'Chapter Hero + Bullets',
  category: 'Chapters & structure',
  kind: 'scene',
  purpose: 'Opens a chapter: its tile lifts out of the chapter grid, settles large on the left, and the chapter takeaways land beside it one at a time, the first one in the accent colour as the thesis.',
  whenToUse: 'Right after a chapter-board reveal, when you state the one-line point of the chapter ("AI is now good enough to edit your videos") and list the 1-3 tools or examples you are about to show.',
  avoid: 'More than 4 bullets or full sentences that run past two lines. It is a summary, not a script.',
  durationInFrames: 180,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'number', type: 'number', default: '1', description: 'Chapter number (1-based); also picks the tile colour and its starting grid slot.'},
    {name: 'label', type: 'string', default: "''", description: 'Chapter name on the tile.'},
    {name: 'bullets', type: 'string[]', default: '[]', description: '2-4 takeaways. The first is the thesis and renders in the accent colour.'},
    {name: 'title', type: 'string', default: "''", description: 'Optional small heading top-left (the board title, for continuity).'},
    {name: 'fromRect', type: '{x, y, w, h} | null', default: 'grid slot of `number` (3x3 board)', description: 'Where the tile starts, in px. Matches chapter-board by default so the cut is seamless.'},
    {name: 'total', type: 'number', default: '9', description: 'Tiles on the board (for the default start slot, ghost grid and tint).'},
    {name: 'tint', type: 'string', default: 'theme-derived', description: 'Tile colour override.'},
    {name: 'ghostGrid', type: 'boolean', default: 'true', description: 'Show the other grid tiles fading away as the hero leaves.'},
  ],
  sources: [{creator: 'Riley Brown', videoId: 'bkPkPmwCaU0', t: '0:46', seconds: 46, note: 'Chapter tile moves from its grid cell to a hero spot; orange thesis bullet, then white bullets beside it.'}],
};

// Mirrors chapter-board's tint + geometry so the hand-off cut lines up.
const tileTint = (theme, i, n) => {
  const c = theme.colors;
  return c.tints[i % c.tints.length];
};

const boardLayout = (n, W, H) => {
  const cols = n <= 4 ? 2 : n <= 9 ? 3 : 4;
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
  return {x0, gw, rect: (i) => ({x: x0 + (i % cols) * (tw + gap), y: area.y + Math.floor(i / cols) * (th + gap), w: tw, h: th})};
};

export default function ChapterHeroBullets({
  theme: th = 'studio', number = 1, label = '', bullets = [], title = '', fromRect = null, total = 9, tint, ghostGrid = true,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const s = useTimeScale(6);
  const {width: W, height: H} = useVideoConfig();
  const n = Math.max(1, total);
  const idx = Math.max(0, Math.min(n - 1, number - 1));
  const L = boardLayout(n, W, H);
  const from = fromRect || L.rect(idx);
  const fill = tint || tileTint(theme, idx, n);
  const items = bullets.slice(0, 4);

  // Hero rect: left third, vertically centred under the heading.
  const hw = W * 0.37;
  const hh = hw / 2.05;
  const hero = {x: L.x0, y: H * 0.53 - hh / 2, w: hw, h: hh};

  // Timeline.
  const sceneIn = ramp(t, 0, s(0.25));
  const exit = ramp(t, dur - 0.45, 0.45, easeInOut);
  const moveAt = s(0.35);
  const mv = springAt(t, moveAt, {damping: 20, stiffness: 75, fps});
  const lift = Math.sin(clamp01(mv) * Math.PI); // mid-flight lift (scale + shadow)
  const r = {x: lerp(from.x, hero.x, mv), y: lerp(from.y, hero.y, mv), w: lerp(from.w, hero.w, mv), h: lerp(from.h, hero.h, mv)};
  const k = Math.min(r.w / hero.w, r.h / hero.h);
  // Label reflows from the slot's 2-line clamp to the hero's 3 lines as it lands.
  const slotText = 1 - clamp01((mv - 0.4) / 0.15);
  const heroText = clamp01((mv - 0.68) / 0.27);
  const ghostOut = ramp(t, s(0.3), s(0.45));
  const bulletsAt = s(1.35);
  const gapB = items.length > 0 ? Math.min(s(0.7), (dur - 0.8 - bulletsAt) / items.length) : 0;

  const bx = hero.x + hero.w + W * 0.045;
  const bw = L.x0 + L.gw - bx;
  const bfs = Math.min(54, H * 0.05);

  return (
    <AbsoluteFill style={{opacity: sceneIn * (1 - exit)}}>
      <SceneBackground theme={theme} />
      {title && (
        <div style={font(theme, 'display', {position: 'absolute', left: L.x0, top: H * 0.115, width: L.gw, fontSize: Math.min(64, H * 0.06), lineHeight: 1.1, color: c.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'})}>{title}</div>
      )}

      {ghostGrid && !fromRect && ghostOut < 1 && Array.from({length: n}, (_, i) => i).filter((i) => i !== idx).map((i) => {
        const g = L.rect(i);
        return (
          <div key={i} style={{
            position: 'absolute', left: g.x, top: g.y, width: g.w, height: g.h, borderRadius: theme.radius.small,
            background: c.surface, border: `${theme.hairline}px solid ${c.line}`,
            opacity: 0.6 * (1 - ghostOut), transform: `scale(${1 - ghostOut * 0.06})`,
          }} />
        );
      })}

      {/* Hero tile */}
      <div style={{
        position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h, borderRadius: theme.radius.small,
        background: fill, overflow: 'hidden', transform: `scale(${1 + lift * 0.04})`,
        boxShadow: theme.shadow !== 'none' ? theme.shadow : 'none',
      }}>
        <div style={{position: 'absolute', inset: 0, borderRadius: theme.radius.small, border: `${Math.max(2, 3 * k)}px solid ${c.text}`}} />
        <div style={font(theme, 'label', {position: 'absolute', left: r.w * 0.06, top: r.h * 0.11, fontSize: 30 * k, color: c.bg, opacity: 0.62, letterSpacing: '0.06em', textTransform: 'none'})}>
          {String(number).padStart(2, '0')}
        </div>
        {[[2, slotText], [3, heroText]].map(([lines, o]) => o > 0 && (
          <div key={lines} style={font(theme, 'body', {
            position: 'absolute', left: r.w * 0.06, right: r.w * 0.06, bottom: r.h * 0.11, opacity: o, transform: lines === 3 ? `translateY(${(1 - o) * 12}px)` : 'none',
            fontSize: Math.min(58, hero.h * 0.17) * k, fontWeight: 700, lineHeight: 1.1, color: c.bg,
            display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: lines, overflow: 'hidden',
          })}>{label}</div>
        ))}
      </div>

      {/* Bullets */}
      <div style={{position: 'absolute', left: bx, width: bw, top: hero.y + hero.h / 2, transform: 'translateY(-50%)', display: 'flex', flexDirection: 'column', gap: bfs * 0.75}}>
        {items.map((b, i) => {
          const p = ramp(t, bulletsAt + i * gapB, s(0.4));
          const lead = i === 0;
          return (
            <div key={i} style={{display: 'flex', gap: bfs * 0.55, alignItems: 'flex-start', opacity: p, transform: `translateX(${(1 - p) * 28}px)`, filter: p < 1 ? `blur(${(1 - p) * 8}px)` : 'none'}}>
              <div style={{flex: 'none', width: bfs * 0.32, height: bfs * 0.32, marginTop: bfs * 0.42, borderRadius: Math.min(theme.radius.pill, bfs), background: lead ? c.accent : c.textMuted}} />
              <div style={font(theme, 'body', {
                fontSize: lead ? bfs * 1.06 : bfs, lineHeight: 1.25, fontWeight: lead ? 700 : 500,
                color: lead ? c.accent : c.text,
                display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 2, overflow: 'hidden',
              })}>{b}</div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  const {width: W, height: H} = useVideoConfig();
  return (
    <AbsoluteFill>
      <ChapterHeroBullets
        theme={theme}
        number={6}
        label="Let agents review each other’s work before it ships"
        title="9 ways teams will use AI next year"
        bullets={[
          'A second agent catches the misses',
          'Reviewer runs the tests',
          'Ship only when both agree',
        ]}
      />
      <div style={{position: 'absolute', right: W * 0.03, bottom: H * 0.04, width: W * 0.13, height: W * 0.13 * 0.75, overflow: 'hidden', borderRadius: resolveTheme(theme).radius.small}}>
        <PlaceholderFace />
      </div>
    </AbsoluteFill>
  );
}
