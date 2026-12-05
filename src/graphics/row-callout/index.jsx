import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeInOut, easeOut, easeIn, useTimeScale} from '../../core/motion.js';
import {resolveTheme, font} from '../../themes/index.jsx';

export const meta = {
  slug: 'row-callout',
  name: 'Row Callout',
  category: 'Annotations',
  kind: 'overlay',
  purpose: 'Draws a box around one row or phrase on a screenshot, then a hand-drawn arrow and a short label point at it. The rest of the screen dims a touch so the eye lands on the box.',
  whenToUse: 'When you say "this one", "right here" or name a single line in a table, schedule, log, pricing grid or settings page that is already on screen. Pair mode (two arrows from the sides) suits a row near the bottom of a table.',
  avoid: 'Boxing several rows at once (use one callout per beat), labels longer than 3 words, or boxes that land in the lower-right corner.',
  durationInFrames: 120,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'target', type: '{x, y, w, h}', default: '{x: 640, y: 480, w: 640, h: 80}', description: 'Area to box, in frame px (1920x1080).'},
    {name: 'label', type: 'string', default: "''", description: 'Short label (1 to 3 words). Omit for arrows only.'},
    {name: 'arrows', type: "'single' | 'pair' | 'none'", default: "'single'", description: 'One arrow from the label, two arrows sweeping in from both sides, or none.'},
    {name: 'side', type: "'auto' | 'left' | 'right'", default: "'auto'", description: 'Which side the label sits on. Auto picks a side with room and keeps clear of the lower-right corner.'},
    {name: 'box', type: 'boolean', default: 'true', description: 'Draw the outline box.'},
    {name: 'dim', type: 'number', default: '0.3', description: 'Darken everything outside the box (0 = off).'},
    {name: 'children', type: 'ReactNode', default: 'none', description: 'Optional footage to draw over (otherwise transparent, for compositing).'},
  ],
  sources: [
    {creator: 'Fireship', videoId: '_uakNjlJ718', t: '0:30', seconds: 30, note: 'Red rounded outline traces itself around one row of a schedule in about 0.25 s, then holds.'},
    {creator: 'Fireship', videoId: '_uakNjlJ718', t: '3:24', seconds: 204, note: 'Two thick cream curved arrows with dark outline sweep in from both sides of a document table to point at one row, about 0.3 s.'},
  ],
};

const estW = (s, fs) => Math.min(760 * (fs / 40), s.length * fs * 0.64 + fs * 1.4);

// Pick a label spot beside the box that stays on screen and out of the lower-right quarter.
function place({target: b, label, side, W, H, fs}) {
  const lw = label ? estW(label, fs) : 0;
  const lh = fs * 1.9;
  const m = 40;
  const cands = {
    'right-above': {x: b.x + b.w + 60, y: b.y - lh - 70},
    'left-above': {x: b.x - lw - 60, y: b.y - lh - 70},
    'right-below': {x: b.x + b.w + 60, y: b.y + b.h + 70},
    'left-below': {x: b.x - lw - 60, y: b.y + b.h + 70},
    'mid-above': {x: b.x + b.w / 2 - lw / 2 + 120, y: b.y - lh - 80},
    'mid-below': {x: b.x + b.w / 2 - lw / 2 + 120, y: b.y + b.h + 80},
  };
  const roomR = W - (b.x + b.w), roomL = b.x;
  const order = side === 'left' ? ['left-above', 'left-below', 'mid-above', 'mid-below']
    : side === 'right' ? ['right-above', 'right-below', 'mid-above', 'mid-below']
    : roomR >= roomL ? ['right-above', 'left-above', 'mid-above', 'right-below', 'left-below', 'mid-below']
    : ['left-above', 'right-above', 'mid-above', 'left-below', 'right-below', 'mid-below'];
  const ok = (p) => p.x >= m && p.y >= m && p.x + lw <= W - m && p.y + lh <= H - m
    && !(p.x + lw > W * 0.75 && p.y + lh > H * 0.75);
  for (const k of order) if (ok(cands[k])) return {...cands[k], w: lw, h: lh, key: k};
  const p = cands[order[0]];
  return {x: Math.max(m, Math.min(W - m - lw, p.x)), y: Math.max(m, Math.min(H * 0.75 - lh, p.y)), w: lw, h: lh, key: order[0]};
}

// A thick hand-drawn arrow: dark outline under a light stroke, head drawn after the shaft.
function Arrow({from, ctrl, to, k, head, theme, scale = 1}) {
  const c = theme.colors;
  const d = `M ${from[0]} ${from[1]} Q ${ctrl[0]} ${ctrl[1]} ${to[0]} ${to[1]}`;
  const ang = Math.atan2(to[1] - ctrl[1], to[0] - ctrl[0]);
  const L = 30 * scale;
  const hp = (a) => [to[0] - Math.cos(ang + a) * L, to[1] - Math.sin(ang + a) * L];
  const [h1, h2] = [hp(0.55), hp(-0.55)];
  const hd = `M ${h1[0]} ${h1[1]} L ${to[0]} ${to[1]} L ${h2[0]} ${h2[1]}`;
  const glow = theme.glow(c.accent) !== 'none';
  const strokes = (w, col) => (
    <>
      <path d={d} pathLength={1} fill="none" stroke={col} strokeWidth={w} strokeLinecap="round" strokeDasharray="1 1" strokeDashoffset={1 - k} />
      {head > 0 && <path d={hd} pathLength={1} fill="none" stroke={col} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 1" strokeDashoffset={1 - head} />}
    </>
  );
  return (
    <g style={{filter: glow ? `drop-shadow(0 0 8px ${c.accent})` : 'none'}}>
      {strokes(17 * scale, c.bg)}
      {strokes(9 * scale, c.text)}
    </g>
  );
}

export default function RowCallout({
  theme: th = 'studio', target = {x: 640, y: 480, w: 640, h: 80}, label = '', arrows = 'single', side = 'auto',
  box = true, dim = 0.3, children,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const ts = useTimeScale(4);
  const {width: W, height: H} = useVideoConfig();
  const u = Math.min(W / 1920, H / 1080);
  const pad = 12 * u;
  const b = {x: target.x * u - pad, y: target.y * u - pad, w: target.w * u + pad * 2, h: target.h * u + pad * 2};
  const fs = 40 * u;
  const lab = label ? place({target: b, label, side, W, H, fs}) : null;

  const out = ramp(t, dur - 0.35, 0.35, easeIn);
  const dimK = ramp(t, ts(0.05), ts(0.4), easeInOut);
  const boxK = ramp(t, ts(0.12), ts(0.38), easeInOut);
  const arrowK = ramp(t, ts(0.62), ts(0.34), easeOut);
  const headK = ramp(t, ts(0.92), ts(0.14), easeOut);
  const pop = springAt(t, ts(0.42), {damping: 13, stiffness: 190, fps});

  const r = Math.min(theme.radius.small, b.h / 2);
  const glow = theme.glow(c.accent) !== 'none';
  const cy = b.y + b.h / 2;

  // Arrow geometry.
  const arrowList = [];
  if (arrows === 'pair') {
    const reach = 230 * u;
    arrowList.push({from: [b.x - reach, cy - 120 * u], ctrl: [b.x - reach * 0.75, cy + 10 * u], to: [b.x - 14 * u, cy]});
    arrowList.push({from: [b.x + b.w + reach, cy - 120 * u], ctrl: [b.x + b.w + reach * 0.75, cy + 10 * u], to: [b.x + b.w + 14 * u, cy]});
  } else if (arrows === 'single' && lab) {
    const above = lab.y + lab.h / 2 < cy;
    const right = lab.key.startsWith('right') || (lab.key.startsWith('mid') && lab.x + lab.w / 2 > b.x + b.w / 2);
    const sx = lab.key.startsWith('mid') ? lab.x + lab.w * 0.25 : lab.x + lab.w / 2;
    const from = [sx, above ? lab.y + lab.h + 14 * u : lab.y - 14 * u];
    let to;
    if (lab.key.startsWith('mid')) to = [Math.min(b.x + b.w - 40 * u, sx - 60 * u), above ? b.y - 12 * u : b.y + b.h + 12 * u];
    else to = [right ? b.x + b.w + 14 * u : b.x - 14 * u, cy];
    const ctrl = lab.key.startsWith('mid') ? [from[0], to[1]] : [from[0], to[1]];
    arrowList.push({from, ctrl: lab.key.startsWith('mid') ? [(from[0] + to[0]) / 2 + 60 * u, (from[1] + to[1]) / 2] : ctrl, to});
  }

  const holeD = `M0 0 H${W} V${H} H0 Z M${b.x} ${b.y} h${b.w} v${b.h} h${-b.w} Z`;
  const boxD = `M ${b.x + r} ${b.y} H ${b.x + b.w - r} Q ${b.x + b.w} ${b.y} ${b.x + b.w} ${b.y + r} V ${b.y + b.h - r} Q ${b.x + b.w} ${b.y + b.h} ${b.x + b.w - r} ${b.y + b.h} H ${b.x + r} Q ${b.x} ${b.y + b.h} ${b.x} ${b.y + b.h - r} V ${b.y + r} Q ${b.x} ${b.y} ${b.x + r} ${b.y} Z`;

  return (
    <AbsoluteFill>
      {children}
      <AbsoluteFill style={{opacity: 1 - out}}>
        <svg width={W} height={H} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          {dim > 0 && <path d={holeD} fillRule="evenodd" fill="#000" opacity={dim * dimK} />}
          {box && (
            <path d={boxD} pathLength={1} fill="none" stroke={c.accent} strokeWidth={5 * u} strokeLinejoin="round"
              strokeDasharray="1 1" strokeDashoffset={1 - boxK} style={{filter: glow ? `drop-shadow(0 0 10px ${c.accent})` : 'none'}} />
          )}
          {arrowList.map((a, i) => <Arrow key={i} {...a} k={arrowK} head={headK} theme={theme} scale={u} />)}
        </svg>
        {lab && (
          <div style={{
            position: 'absolute', left: lab.x, top: lab.y, height: lab.h, maxWidth: 780 * u,
            display: 'flex', alignItems: 'center', padding: `0 ${fs * 0.7}px`, boxSizing: 'border-box',
            background: c.accent, borderRadius: theme.radius.pill, boxShadow: theme.shadow,
            transform: `scale(${Math.max(0, pop)}) rotate(${(1 - Math.min(1, pop)) * -6 - 2}deg)`,
            transformOrigin: lab.key.includes('above') ? 'center bottom' : 'center top',
            opacity: Math.min(1, pop * 2),
          }}>
            <div style={font(theme, 'label', {fontSize: fs * 0.72, color: c.onAccent, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'})}>{label}</div>
          </div>
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

// ---- Example footage: a generic dark "automation runs" table (stand-in for a screenshot). ----
const TABLE = {x: 250, y: 250, w: 1220, head: 74, row: 86};
const ROWS = [
  ['08:00', 'Lead enrichment', 'Sales', 'Done'],
  ['09:30', 'Invoice sync', 'Finance', 'Done'],
  ['11:00', 'Weekly report draft', 'Ops', 'Done'],
  ['12:30', 'Refund approvals', 'Support', 'Failed'],
  ['14:00', 'Inbox triage', 'Ops', 'Running'],
  ['15:30', 'CRM cleanup', 'Sales', 'Queued'],
];
const TARGET_ROW = 3;
const SAMPLE_TARGET = {x: TABLE.x + 24, y: TABLE.y + TABLE.head + TARGET_ROW * TABLE.row + 10, w: TABLE.w - 48, h: TABLE.row - 20};

function SampleTable() {
  const ui = {bg: '#16171b', panel: '#1e2026', line: '#2b2e36', text: '#e6e7ea', dim: '#80848f'};
  const chip = {Done: '#2fb56a', Failed: '#e5484d', Running: '#3b82f6', Queued: '#80848f'};
  const cols = [150, 520, 240, 200];
  return (
    <AbsoluteFill style={{background: ui.bg, fontFamily: '"ML Inter", Inter, sans-serif'}}>
      <div style={{position: 'absolute', left: TABLE.x, top: 150, color: ui.text, fontSize: 40, fontWeight: 700, letterSpacing: '-0.02em'}}>Automation runs</div>
      <div style={{position: 'absolute', left: TABLE.x + 380, top: 162, color: ui.dim, fontSize: 24}}>Today · 6 workflows</div>
      <div style={{position: 'absolute', left: TABLE.x, top: TABLE.y, width: TABLE.w, borderRadius: 16, background: ui.panel, border: `1px solid ${ui.line}`, overflow: 'hidden'}}>
        <div style={{height: TABLE.head, display: 'flex', alignItems: 'center', padding: '0 34px', borderBottom: `1px solid ${ui.line}`, color: ui.dim, fontSize: 20, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase'}}>
          {['Time', 'Workflow', 'Owner', 'Status'].map((h, i) => <div key={h} style={{width: cols[i]}}>{h}</div>)}
        </div>
        {ROWS.map((r, i) => (
          <div key={i} style={{height: TABLE.row, display: 'flex', alignItems: 'center', padding: '0 34px', borderBottom: i < ROWS.length - 1 ? `1px solid ${ui.line}` : 'none', fontSize: 28}}>
            <div style={{width: cols[0], color: ui.dim, fontVariantNumeric: 'tabular-nums'}}>{r[0]}</div>
            <div style={{width: cols[1], color: ui.text, fontWeight: 600}}>{r[1]}</div>
            <div style={{width: cols[2], color: ui.dim}}>{r[2]}</div>
            <div style={{display: 'flex', alignItems: 'center', gap: 12, color: ui.text, fontSize: 24, fontWeight: 600}}>
              <div style={{width: 12, height: 12, borderRadius: 6, background: chip[r[3]]}} />{r[3]}
            </div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <AbsoluteFill>
      <SampleTable />
      <RowCallout theme={theme} target={SAMPLE_TARGET} label="The failure" />
    </AbsoluteFill>
  );
}
