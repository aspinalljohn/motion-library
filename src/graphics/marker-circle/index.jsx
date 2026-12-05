import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeInOut, easeIn, prng, useTimeScale} from '../../core/motion.js';
import {resolveTheme, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';

export const meta = {
  slug: 'marker-circle',
  name: 'Marker Circle',
  category: 'Annotations',
  kind: 'overlay',
  purpose: 'A hand-drawn marker loop circles the one option that wins, in a single quick stroke that overshoots its start like a real pen. One colour, one loop: "this one".',
  whenToUse: 'When you pick a winner out of a set already on screen: a plan on a pricing page, one tool among several, one number in a table, one icon in a diagram. Optional 1 to 3 word label for the verdict.',
  avoid: 'Circling more than one thing per beat, tiny targets under about 60 px, or targets in the lower-right corner.',
  durationInFrames: 105,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'target', type: '{x, y, w, h}', default: '{x: 760, y: 400, w: 400, h: 280}', description: 'Box to circle, in frame px (1920x1080). The loop sits just outside it.'},
    {name: 'label', type: 'string', default: "''", description: 'Optional hand-lettered verdict beside the loop (1 to 3 words).'},
    {name: 'labelSide', type: "'auto' | 'top' | 'bottom'", default: "'auto'", description: 'Where the label sits. Auto prefers above.'},
    {name: 'color', type: 'string', default: 'theme accent', description: 'Marker colour override (use a theme colour, e.g. theme.colors.positive).'},
    {name: 'strokeWidth', type: 'number', default: '10', description: 'Marker thickness in px.'},
    {name: 'seed', type: 'number', default: '3', description: 'Changes the wobble of the hand-drawn loop.'},
    {name: 'delay', type: 'number', default: '0.15', description: 'Seconds before the pen starts.'},
    {name: 'boil', type: 'boolean', default: 'false', description: 'Redraw the wobble every few frames (hand-animated look).'},
    {name: 'children', type: 'ReactNode | src', default: 'none', description: 'Optional footage to draw over (otherwise transparent, for compositing).'},
  ],
  sources: [
    {creator: 'Alex Hormozi', videoId: 'pwZJcLZc3_Y', t: '1:04', seconds: 64, note: 'Green imperfect marker ellipse drawn in one ~0.4 s eased stroke around one icon of a whiteboard set, overshooting its closure; stays for the scene.'},
  ],
};

// A wobbly loop around (cx, cy): starts upper-left, runs clockwise past its start
// and spirals slightly outward so the ends overlap instead of meeting.
function loopPath(cx, cy, rx, ry, seed) {
  const r = prng(seed);
  const ph = [r() * 6.28, r() * 6.28, r() * 6.28];
  const amp = [0.03 + r() * 0.02, 0.015 + r() * 0.015, 0.01];
  const tilt = (-6 + r() * 4) * Math.PI / 180;
  const start = -2.35 + (r() - 0.5) * 0.3;
  const sweep = Math.PI * 2 + 0.55;
  const N = 90;
  const pts = [];
  for (let i = 0; i <= N; i++) {
    const s = i / N;
    const th = start + sweep * s;
    const f = (0.955 + 0.09 * s) * (1 + amp[0] * Math.sin(th * 2 + ph[0]) + amp[1] * Math.sin(th * 3 + ph[1]) + amp[2] * Math.sin(th * 5 + ph[2]));
    const ex = rx * f * Math.cos(th);
    const ey = ry * f * Math.sin(th);
    pts.push([cx + ex * Math.cos(tilt) - ey * Math.sin(tilt), cy + ex * Math.sin(tilt) + ey * Math.cos(tilt)]);
  }
  return 'M' + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' L');
}

export default function MarkerCircle({
  theme: th = 'studio', target = {x: 760, y: 400, w: 400, h: 280}, label = '', labelSide = 'auto', color,
  strokeWidth = 10, seed = 3, delay = 0.15, boil = false, children,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const ts = useTimeScale(3.5);
  const {width: W, height: H} = useVideoConfig();
  const u = Math.min(W / 1920, H / 1080);
  const col = color || c.accent;

  const cx = (target.x + target.w / 2) * u;
  const cy = (target.y + target.h / 2) * u;
  const rx = (target.w / 2) * u * 1.32 + 16 * u;
  const ry = (target.h / 2) * u * 1.32 + 16 * u;
  const s = boil ? seed + Math.floor(t * 8) % 3 : seed;
  const d = loopPath(cx, cy, rx, ry, s);

  const draw = ramp(t, ts(delay), ts(0.5), easeInOut);
  const out = ramp(t, dur - 0.35, 0.35, easeIn);
  const pop = springAt(t, ts(delay + 0.42), {damping: 12, stiffness: 170, fps});
  const glow = theme.glow(col) !== 'none';

  // Label: above the loop unless there is no room (or asked otherwise).
  const fs = 54 * u;
  const roomTop = cy - ry - fs * 1.4 > 30 * u;
  const top = labelSide === 'top' || (labelSide === 'auto' && roomTop);
  const ly = top ? cy - ry - fs * 0.55 : cy + ry + fs * 0.6;
  const lx = Math.min(W * 0.72, cx + rx * 0.35);

  return (
    <AbsoluteFill>
      {children ? <Media src={children} /> : null}
      <AbsoluteFill style={{opacity: 1 - out}}>
        <svg width={W} height={H} style={{position: 'absolute', inset: 0, overflow: 'visible', filter: glow ? `drop-shadow(0 0 10px ${col})` : 'none'}}>
          <path d={d} pathLength={1} fill="none" stroke={col} strokeWidth={strokeWidth * u} strokeLinecap="round" strokeLinejoin="round"
            strokeDasharray="1 1" strokeDashoffset={1 - draw} opacity={0.96} />
          <path d={d} pathLength={1} fill="none" stroke={col} strokeWidth={strokeWidth * u * 0.35} strokeLinecap="round"
            strokeDasharray="1 1" strokeDashoffset={1 - draw} opacity={0.5} transform={`translate(${2.5 * u} ${-2 * u})`} />
        </svg>
        {label && (
          <div style={{
            position: 'absolute', left: lx, top: ly, transform: `translate(-50%, ${top ? '-100%' : '0'}) rotate(-5deg) scale(${Math.max(0, pop)})`,
            transformOrigin: top ? 'center bottom' : 'center top', opacity: Math.min(1, pop * 2),
            ...font(theme, 'display', {fontSize: fs, lineHeight: 1.1, color: col, whiteSpace: 'nowrap', maxWidth: 720 * u, overflow: label.length > 20 ? 'hidden' : 'visible', textOverflow: 'ellipsis', padding: `${6 * u}px ${10 * u}px`}),
            WebkitTextStroke: `${10 * u}px ${c.bg}`, paintOrder: 'stroke fill',
            textShadow: glow ? `0 0 18px ${col}` : 'none',
          }}>{label}</div>
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

// ---- Example footage: three generic option cards (stand-in for a pricing page or slide). ----
const CARD = {w: 340, h: 320, y: 440, gap: 140};
const OPTIONS = [
  {title: 'By hand', stat: '6 hrs', sub: 'every week', icon: 'clock'},
  {title: 'Automated', stat: '10 min', sub: 'every week', icon: 'bolt'},
  {title: 'Outsourced', stat: '$900', sub: 'every month', icon: 'people'},
];
const cardX = (i) => (1920 - (CARD.w * 3 + CARD.gap * 2)) / 2 + i * (CARD.w + CARD.gap);
const SAMPLE_TARGET = {x: cardX(1), y: CARD.y, w: CARD.w, h: CARD.h};

function Icon({kind, color}) {
  const p = {fill: 'none', stroke: color, strokeWidth: 5, strokeLinecap: 'round', strokeLinejoin: 'round'};
  return (
    <svg width={64} height={64} viewBox="0 0 64 64">
      {kind === 'clock' && <><circle cx="32" cy="32" r="24" {...p} /><path d="M32 18 V32 L42 38" {...p} /></>}
      {kind === 'bolt' && <path d="M36 6 L14 36 H30 L26 58 L50 26 H34 Z" {...p} />}
      {kind === 'people' && <><circle cx="24" cy="24" r="9" {...p} /><circle cx="44" cy="26" r="7" {...p} /><path d="M8 54 C 10 40, 38 40, 40 54" {...p} /><path d="M42 40 C 50 40, 56 46, 57 54" {...p} /></>}
    </svg>
  );
}

function SampleOptions() {
  const ui = {bg: '#111215', panel: '#1b1c21', line: '#2c2f37', text: '#ecedf0', dim: '#8a8e98'};
  return (
    <AbsoluteFill style={{background: ui.bg, fontFamily: '"ML Inter", Inter, sans-serif'}}>
      <div style={{position: 'absolute', top: 150, width: '100%', textAlign: 'center', color: ui.text, fontSize: 52, fontWeight: 800, letterSpacing: '-0.02em'}}>Weekly reporting</div>
      <div style={{position: 'absolute', top: 222, width: '100%', textAlign: 'center', color: ui.dim, fontSize: 28}}>Three ways to get it done</div>
      {OPTIONS.map((o, i) => (
        <div key={i} style={{position: 'absolute', left: cardX(i), top: CARD.y, width: CARD.w, height: CARD.h, boxSizing: 'border-box', borderRadius: 22, background: ui.panel, border: `1px solid ${ui.line}`, padding: 40, display: 'flex', flexDirection: 'column'}}>
          <Icon kind={o.icon} color={ui.text} />
          <div style={{color: ui.dim, fontSize: 26, fontWeight: 600, marginTop: 26}}>{o.title}</div>
          <div style={{color: ui.text, fontSize: 72, fontWeight: 800, letterSpacing: '-0.03em', marginTop: 8}}>{o.stat}</div>
          <div style={{color: ui.dim, fontSize: 24, marginTop: 2}}>{o.sub}</div>
        </div>
      ))}
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <AbsoluteFill>
      <SampleOptions />
      <MarkerCircle theme={theme} target={SAMPLE_TARGET} label="This one" />
    </AbsoluteFill>
  );
}
