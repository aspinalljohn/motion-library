import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeInOut, easeIn, prng, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';

export const meta = {
  slug: 'pictogram-scale',
  name: 'Pictogram Scale',
  category: 'Data',
  kind: 'scene',
  purpose: 'A crowd of person icons stamps in row by row, then the rest dim and one (or a few) light up with a ring: "1 in 100" made visible. The stairs variant shows people climbing toward a ceiling line that only the last one reaches.',
  whenToUse: 'For odds, survivorship and ceilings: "only 1 in 100 sellers ever passes a million", "most stall at $250K and only one makes it through". Land the highlight on the number.',
  avoid: 'Precise percentages (it reads as a ratio, not a measure), or more than ~200 icons. Highlighting more than a handful.',
  durationInFrames: 165,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'mode', type: "'crowd' | 'stairs'", default: "'crowd'", description: 'crowd: a grid of people with a few highlighted. stairs: people on ascending steps under a ceiling line.'},
    {name: 'total', type: 'number', default: '100', description: 'Crowd mode: number of people (max 240).'},
    {name: 'highlight', type: 'number', default: '1', description: 'Crowd mode: how many light up.'},
    {name: 'highlightAt', type: 'number[]', default: 'auto', description: 'Crowd mode: exact icon indexes to light up (0-based), instead of a seeded pick.'},
    {name: 'stairs', type: 'number[]', default: '[4, 3, 3, 2, 1]', description: 'Stairs mode: people per step, bottom to top. The top step lights up.'},
    {name: 'ceilingLabel', type: 'string', default: "''", description: 'Stairs mode: pill on the ceiling line, e.g. "$1M / yr".'},
    {name: 'stat', type: 'string', default: "'<highlight> in <total>'", description: 'Big ratio beside the pictogram. The first word is painted in the accent.'},
    {name: 'caption', type: 'string', default: "''", description: 'Short line under the ratio (wraps to 2 lines).'},
    {name: 'seed', type: 'number', default: '7', description: 'Seed for the default highlight pick.'},
  ],
  sources: [
    {creator: 'Alex Hormozi', videoId: 'pwZJcLZc3_Y', t: '5:30', seconds: 330, note: 'Rows of tiny figures stamp in with one figure on a podium circled in green (survivorship); also 20 people vs a 5 million dot block at 10:42.'},
    {creator: 'Alex Hormozi', videoId: 'pwZJcLZc3_Y', t: '2:30', seconds: 150, note: 'Ceiling line with a $1B pill; figures climb ascending steps and only the last one reaches the line.'},
  ],
};

// Simple pictogram person (head + rounded torso). Width is 0.62 x height.
const Person = ({h, color}) => (
  <svg width={h * 0.62} height={h} viewBox="0 0 40 64" style={{display: 'block', overflow: 'visible'}}>
    <circle cx="20" cy="11" r="9.5" fill={color} />
    <path d="M3 64 V38 Q3 24.5 20 24.5 Q37 24.5 37 38 V64 Z" fill={color} />
  </svg>
);

function gridFor(n, W, H) {
  let best = {cols: 1, rows: n, size: 0, score: -1};
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const size = Math.min(H / rows / 1.12, W / cols / 0.84);
    const score = size * (n % cols === 0 ? 1 : 0.7);
    if (score > best.score) best = {cols, rows, size, score};
  }
  return best;
}

const cw = (ch) => (/[0-9]/.test(ch) ? 0.62 : /[MW%]/.test(ch) ? 0.86 : /[A-Z$#&]/.test(ch) ? 0.68 : /[.,:;'!|i]/.test(ch) ? 0.3 : ch === ' ' ? 0.28 : 0.56);
const em = (str) => [...String(str || '')].reduce((a, ch) => a + cw(ch), 0);

export default function PictogramScale({
  theme: th = 'studio', mode = 'crowd', total = 100, highlight = 1, highlightAt, stairs = [4, 3, 3, 2, 1],
  ceilingLabel = '', stat, caption = '', seed = 7,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const s = useTimeScale(5.5);
  const glowy = theme.glow(c.accent) !== 'none';
  const round = theme.radius.pill > 10;

  const bgIn = ramp(t, 0, s(0.35));
  const exit = ramp(t, dur - 0.45, 0.42, easeIn);
  const hiAt = s(mode === 'stairs' ? 2.15 : 1.75);
  const hiK = ramp(t, hiAt, s(0.45), easeInOut);

  // Figures: {x, y (feet), h, lit, at}
  const figs = [];
  let ceiling = null;
  let stepsPath = null;
  let stepsFill = null;
  let stepDraw = 0;
  let stairsN = 0;
  let litN = 0;

  if (mode === 'stairs') {
    const counts = (stairs && stairs.length ? stairs : [4, 3, 3, 2, 1]).map((v) => Math.max(0, Math.round(v)));
    const S = counts.length;
    const sx0 = 160, sx1 = 1190, base = 880;
    const stepW = (sx1 - sx0) / S;
    const rise = Math.min(88, 430 / S);
    const figH = Math.min(80, rise * 0.95, (stepW - 24) / Math.max(...counts, 1) / 0.66);
    const pts = [[sx0, base]];
    counts.forEach((_, i) => {
      const y = base - (i + 1) * rise;
      pts.push([sx0 + i * stepW, y], [sx0 + (i + 1) * stepW, y]);
    });
    pts.push([sx1, base]);
    stepsPath = pts.slice(0, -1).map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ');
    stepsFill = `${pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ')} Z`;
    stepDraw = ramp(t, s(0.25), s(0.3 + S * 0.2), easeInOut);
    counts.forEach((n, i) => {
      const y = base - (i + 1) * rise;
      const sp = Math.min(figH * 0.62 * 1.3, (stepW - 24) / Math.max(1, n));
      const cx = sx0 + (i + 0.5) * stepW;
      for (let j = 0; j < n; j++) {
        figs.push({x: cx + (j - (n - 1) / 2) * sp, y, h: figH, lit: i === S - 1, at: s(0.45 + i * 0.22 + j * 0.05)});
      }
    });
    stairsN = counts.reduce((a, v) => a + v, 0);
    litN = counts[S - 1] || 0;
    const topY = base - S * rise - figH - 4;
    ceiling = {y: topY, x0: 170, x1: sx1 + 40};
  } else {
    const n = Math.max(1, Math.min(240, Math.round(total)));
    const W = 1060, H = 640, gx = 160, gy = 230;
    const g = gridFor(n, W, H);
    const h = g.size;
    // Pack cells tightly around the icon and centre the block in the area.
    const cellW = h * 0.84, cellH = h * 1.12;
    const usedW = cellW * g.cols, usedH = cellH * g.rows;
    const oy = gy + (H - usedH) / 2;
    let lit = new Set();
    if (Array.isArray(highlightAt) && highlightAt.length) lit = new Set(highlightAt);
    else {
      const r = prng(seed * 131 + n);
      const k = Math.max(0, Math.min(n, Math.round(highlight)));
      let guard = 0;
      while (lit.size < k && guard++ < 1000) {
        // Prefer icons away from the edges so the ring has room.
        // Bias toward the middle of the crowd so the ring has room and reads as "one of them".
        const row = Math.floor(r() * g.rows);
        const col = Math.floor(g.cols * (0.25 + r() * 0.5));
        const idx = row * g.cols + col;
        if (idx < n && (g.rows < 3 || (row > 0 && row < g.rows - 1)) && col > 0 && col < g.cols - 1) lit.add(idx);
        else if (guard > 400 && idx < n) lit.add(idx);
      }
    }
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / g.cols), col = i % g.cols;
      figs.push({
        x: gx + (W - usedW) / 2 + (col + 0.5) * cellW,
        y: oy + (row + 1) * cellH - (cellH - h) / 2,
        h, lit: lit.has(i), at: s(0.3 + row * 0.08 + col * (0.55 / g.cols)),
      });
    }
    litN = lit.size;
  }

  const statText = stat ?? `${litN} in ${mode === 'stairs' ? stairsN : Math.min(240, Math.round(total))}`;
  const [statHead, ...statRest] = statText.split(' ');
  const statFs = Math.min(170, 530 / Math.max(1, em(statText) * Math.min(theme.displayWidth || 1, 1.1)));
  const statIn = springAt(t, hiAt + s(0.15), {damping: 14, stiffness: 160, fps});
  const capIn = ramp(t, hiAt + s(0.4), s(0.45));
  const labelX = 1300;

  const ceilK = ceiling ? ramp(t, s(0.4 + (stairs?.length || 5) * 0.22), s(0.6), easeInOut) : 0;
  const pillK = ceiling ? springAt(t, s(0.4 + (stairs?.length || 5) * 0.22) + s(0.5), {damping: 12, stiffness: 200, fps}) : 0;

  return (
    <AbsoluteFill style={{opacity: bgIn * (1 - exit), filter: exit > 0 ? `blur(${exit * 8}px)` : 'none'}}>
      <SceneBackground theme={theme} />

      {mode === 'stairs' && (
        <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
          <path d={stepsFill} fill={c.surface2} opacity={0.55 * stepDraw} />
          <path d={stepsPath} fill="none" stroke={c.textMuted} strokeWidth={4} strokeLinejoin={round ? 'round' : 'miter'} strokeLinecap={round ? 'round' : 'butt'}
            pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - stepDraw} />
        </svg>
      )}

      {ceiling && (
        <>
          <div style={{position: 'absolute', left: ceiling.x0, top: ceiling.y - 2, height: 4, width: (ceiling.x1 - ceiling.x0) * ceilK, background: c.text, opacity: 0.9, borderRadius: round ? 2 : 0}} />
          {ceilingLabel && (
            <div style={font(theme, 'label', {
              position: 'absolute', left: ceiling.x1, top: ceiling.y - 34, height: 68, padding: '0 28px', display: 'flex', alignItems: 'center',
              transform: `translateX(-100%) translateY(-58px) scale(${Math.max(0, pillK)})`, transformOrigin: 'right bottom',
              background: c.accent, color: c.onAccent, borderRadius: theme.radius.pill, fontSize: 30, letterSpacing: '0.04em', whiteSpace: 'nowrap',
              boxShadow: glowy ? `0 0 22px ${c.accent}` : 'none',
            })}>{ceilingLabel}</div>
          )}
        </>
      )}

      {figs.map((f, i) => {
        const k = springAt(t, f.at, {damping: 11, stiffness: 210, fps});
        if (k <= 0.001) return null;
        const litPop = f.lit ? springAt(t, hiAt, {damping: 10, stiffness: 180, fps}) : 0;
        const scale = k * (1 + 0.22 * litPop);
        const color = f.lit && t >= hiAt ? c.accent : c.text;
        const dim = f.lit ? 1 : 1 - hiK * 0.7;
        return (
          <div key={i} style={{
            position: 'absolute', left: f.x - (f.h * 0.62) / 2, top: f.y - f.h,
            transform: `scale(${scale})`, transformOrigin: '50% 100%', opacity: dim * Math.min(1, k * 1.5),
            filter: f.lit && glowy && t >= hiAt ? `drop-shadow(0 0 10px ${c.accent})` : 'none',
          }}>
            <Person h={f.h} color={color} />
          </div>
        );
      })}

      {/* Rings around the lit figures. */}
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        {figs.filter((f) => f.lit).map((f, i) => {
          const draw = ramp(t, hiAt + s(0.1 + i * 0.06), s(0.45), easeInOut);
          const rr = f.h * 0.86;
          const cy = f.y - f.h * 0.56;
          return (
            <ellipse key={i} cx={f.x} cy={cy} rx={rr * 0.82} ry={rr} fill="none" stroke={c.accent} strokeWidth={Math.max(3, f.h * 0.06)}
              pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} transform={`rotate(-8 ${f.x} ${cy})`}
              style={{filter: glowy ? `drop-shadow(0 0 8px ${c.accent})` : 'none'}} opacity={draw > 0 ? 1 : 0} />
          );
        })}
      </svg>

      {/* The ratio. */}
      <div style={{position: 'absolute', left: labelX, top: mode === 'stairs' ? 300 : 380, width: 540}}>
        <div style={font(theme, 'display', {
          fontSize: statFs, lineHeight: 1, whiteSpace: 'nowrap', color: c.text, opacity: Math.min(1, statIn * 1.4),
          transform: `translateY(${(1 - Math.min(1, statIn)) * 24}px) scale(${0.92 + 0.08 * statIn})`, transformOrigin: 'left bottom',
        })}>
          <span style={{color: c.accent, textShadow: glowy ? theme.glow(c.accent) : 'none'}}>{statHead}</span>
          {statRest.length ? ` ${statRest.join(' ')}` : ''}
        </div>
        {caption && (
          <div style={font(theme, 'body', {
            fontSize: 40, lineHeight: 1.22, color: c.textMuted, marginTop: 26, textWrap: 'balance', opacity: capIn, transform: `translateY(${(1 - capIn) * 12}px)`,
            display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
          })}>{caption}</div>
        )}
      </div>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <PictogramScale
      theme={theme}
      total={100}
      highlight={1}
      stat="1 in 100"
      caption="sellers ever pass $1M a year"
    />
  );
}
