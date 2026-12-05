import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, ramp, easeInOut, easeOutExpo, easeIn, useTimeScale} from '../../core/motion.js';
import {resolveTheme} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';

export const meta = {
  slug: 'list-pointer',
  name: 'List Pointer',
  category: 'Annotations',
  kind: 'overlay',
  purpose: 'A pointer sits beside a list on screen and steps down one item at a time as you read them; the rest of the list dims so the current item reads brightest.',
  whenToUse: 'When you walk through a numbered list that is already on screen (a post, a doc, a slide, release notes): set one time per item, matched to when you start reading it.',
  avoid: 'Lists you skip around in, items closer than about 40 px apart, or lists in the lower-right corner of the frame.',
  durationInFrames: 165,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'items', type: 'number[] | Array<{y, h}>', default: '[]', description: 'Vertical centre of each list item in frame px (or {y, h} for tall items).'},
    {name: 'x', type: 'number', default: '480', description: 'Left edge of the item text in frame px; the pointer sits just left of it.'},
    {name: 'width', type: 'number', default: '900', description: 'Item width in px, for the dim and band.'},
    {name: 'rowHeight', type: 'number', default: '56', description: 'Item height when items are plain numbers.'},
    {name: 'times', type: 'number[]', default: 'evenly spread', description: 'Second each item becomes current.'},
    {name: 'pointer', type: "'hand' | 'chevron' | ReactNode", default: "'hand'", description: 'Pointer shape, or your own node (it is centred on the item, pointing right).'},
    {name: 'focus', type: "'dim' | 'band' | 'none'", default: "'dim'", description: 'Dim the other items, tint a band behind the current one, or pointer only.'},
    {name: 'dim', type: 'number', default: '0.55', description: 'Strength of the dim on other items.'},
    {name: 'children', type: 'ReactNode | src', default: 'none', description: 'Optional footage to draw over (otherwise transparent, for compositing).'},
  ],
  sources: [
    {creator: 'Fireship', videoId: '_uakNjlJ718', t: '4:06', seconds: 246, note: 'Yellow pointing hand left of a numbered list in a post screenshot; small bob loop, steps to the next line in about 0.2 s as the narration moves on.'},
  ],
};

function Hand({fill, ink, size}) {
  const s = {fill, stroke: ink, strokeWidth: 4.5, strokeLinejoin: 'round'};
  return (
    <svg width={size * 1.45} height={size} viewBox="0 0 104 72" style={{display: 'block', overflow: 'visible'}}>
      <rect x="2" y="22" width="14" height="38" rx="4" {...s} />
      <rect x="12" y="16" width="44" height="48" rx="15" {...s} />
      <rect x="36" y="36" width="26" height="12" rx="6" {...s} />
      <rect x="36" y="47" width="24" height="11" rx="5.5" {...s} />
      <rect x="34" y="57" width="20" height="10" rx="5" {...s} />
      <rect x="36" y="20" width="64" height="17" rx="8.5" {...s} />
      <path d="M24 22 C 26 10, 40 6, 50 12 C 54 15, 52 22, 46 23 L 30 25 Z" {...s} />
    </svg>
  );
}

function Chevron({fill, ink, size}) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" style={{display: 'block', overflow: 'visible'}}>
      <path d="M14 10 L54 32 L14 54 Q 22 32 14 10 Z" fill={fill} stroke={ink} strokeWidth="4" strokeLinejoin="round" />
    </svg>
  );
}

const roundRect = (x, y, w, h, r) => `M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} H${x + r} Q${x} ${y + h} ${x} ${y + h - r} V${y + r} Q${x} ${y} ${x + r} ${y} Z`;

export default function ListPointer({
  theme: th = 'studio', items = [], x = 480, width = 900, rowHeight = 56, times, pointer = 'hand',
  focus = 'dim', dim = 0.55, children,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const ts = useTimeScale(5.5);
  const {width: W, height: H} = useVideoConfig();
  const u = Math.min(W / 1920, H / 1080);
  const rows = items.map((it) => (typeof it === 'number' ? {y: it * u, h: rowHeight * u} : {y: it.y * u, h: (it.h || rowHeight) * u}));
  const n = rows.length;
  const out = ramp(t, dur - 0.35, 0.35, easeIn);
  if (!n) return <AbsoluteFill>{children ? <Media src={children} /> : null}</AbsoluteFill>;

  const first = ts(0.35);
  const step = Math.max(0.3, (dur - first - 0.9) / n);
  const at = (times && times.length ? times : rows.map((_, i) => first + i * step)).slice(0, n);
  while (at.length < n) at.push(at[at.length - 1] + step);

  // Continuous index: steps ease between rows.
  const moveDur = ts(0.24);
  let pos = 0;
  for (let i = 1; i < n; i++) pos += ramp(t, at[i], moveDur, easeInOut);
  const i0 = Math.min(n - 1, Math.floor(pos));
  const f = pos - i0;
  const i1 = Math.min(n - 1, i0 + 1);
  const cy = rows[i0].y + (rows[i1].y - rows[i0].y) * f;
  const ch = rows[i0].h + (rows[i1].h - rows[i0].h) * f;

  const enter = ramp(t, at[0] - ts(0.08), ts(0.4), easeOutExpo);
  const focusK = ramp(t, at[0], ts(0.3), easeInOut);
  const X = x * u;
  const wpx = width * u;
  const size = Math.max(36, Math.min(74, ch * 1.05));
  // Poke toward the item; a fresh poke on each step.
  const since = t - at[Math.min(n - 1, Math.round(pos))];
  const poke = (0.5 - 0.5 * Math.cos(Math.max(0, since) * Math.PI * 2 / 0.7)) * 7 * u;
  const tipX = X - 16 * u;

  const padX = 22 * u;
  const top = rows[0].y - rows[0].h / 2 - 12 * u;
  const bottom = rows[n - 1].y + rows[n - 1].h / 2 + 12 * u;
  const hole = roundRect(X - padX, cy - ch / 2 - 9 * u, wpx + padX * 2, ch + 18 * u, Math.min(theme.radius.small, ch / 2));
  const region = `M${X - padX - 30 * u} ${top - 14 * u} H${X + wpx + padX + 30 * u} V${bottom + 14 * u} H${X - padX - 30 * u} Z`;
  const glow = theme.glow(c.accent) !== 'none';

  const mark = pointer === 'chevron'
    ? <Chevron fill={c.accent} ink={c.bg} size={size} />
    : pointer === 'hand' || pointer == null ? <Hand fill={c.accent} ink={c.bg} size={size} />
    : pointer;
  const markW = pointer === 'chevron' ? size : pointer === 'hand' || pointer == null ? size * 1.45 : size;

  return (
    <AbsoluteFill>
      {children ? <Media src={children} /> : null}
      <AbsoluteFill style={{opacity: 1 - out}}>
        {focus === 'dim' && (
          <svg width={W} height={H} style={{position: 'absolute', inset: 0, filter: `blur(${7 * u}px)`}}>
            <path d={`${region} ${hole}`} fillRule="evenodd" fill="#000" opacity={dim * focusK} />
          </svg>
        )}
        <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
          {focus === 'band' && (
            <g opacity={focusK}>
              <path d={hole} fill={`color-mix(in srgb, ${c.accent} 18%, transparent)`} stroke={c.accent} strokeOpacity={0.5} strokeWidth={theme.hairline * 1.5} />
            </g>
          )}
        </svg>
        <div style={{
          position: 'absolute', left: tipX - markW - (1 - enter) * 110 * u + poke, top: cy, width: markW,
          transform: 'translateY(-50%)', opacity: enter,
          filter: glow ? `drop-shadow(0 0 10px ${c.accent})` : `drop-shadow(0 6px 14px rgba(0,0,0,.35))`,
        }}>{mark}</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

// ---- Example footage: a generic dark post with a numbered list (stand-in for a screenshot). ----
const POST = {x: 380, y: 130, w: 1160, listX: 540, listY: 450, gap: 78};
const LIST = [
  'Turn every form reply into a CRM row',
  'Draft the weekly report from your dashboards',
  'Route support emails by urgency',
  'Chase unpaid invoices on day 7 and day 14',
  'Summarise every sales call into next steps',
];
const SAMPLE_ITEMS = LIST.map((_, i) => POST.listY + i * POST.gap);

function SamplePost() {
  const ui = {bg: '#0c0d10', panel: '#16171b', line: '#2b2e36', text: '#e6e7ea', dim: '#80848f'};
  return (
    <AbsoluteFill style={{background: ui.bg, fontFamily: '"ML Inter", Inter, sans-serif'}}>
      <div style={{position: 'absolute', left: POST.x, top: POST.y, width: POST.w, height: 860, borderRadius: 24, background: ui.panel, border: `1px solid ${ui.line}`}} />
      <div style={{position: 'absolute', left: POST.x + 56, top: POST.y + 50, display: 'flex', alignItems: 'center', gap: 20}}>
        <div style={{width: 72, height: 72, borderRadius: 36, background: 'linear-gradient(135deg,#5b8cff,#2bd4a4)'}} />
        <div>
          <div style={{color: ui.text, fontSize: 30, fontWeight: 700}}>Ops Notes</div>
          <div style={{color: ui.dim, fontSize: 24, marginTop: 2}}>@opsnotes</div>
        </div>
      </div>
      <div style={{position: 'absolute', left: POST.x + 56, top: POST.y + 160, width: POST.w - 112, color: ui.text, fontSize: 32, lineHeight: 1.45}}>
        Five automations every small team should run before hiring anyone else:
      </div>
      {LIST.map((s, i) => (
        <div key={i} style={{position: 'absolute', left: POST.listX, top: SAMPLE_ITEMS[i] - 28, height: 56, lineHeight: '56px', color: ui.text, fontSize: 31, whiteSpace: 'nowrap'}}>
          <span style={{color: ui.dim, marginRight: 14}}>{i + 1}.</span>{s}
        </div>
      ))}
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <AbsoluteFill>
      <SamplePost />
      <ListPointer theme={theme} items={SAMPLE_ITEMS} x={POST.listX} width={860} times={[0.4, 1.3, 2.2, 3.1, 4.0]} />
    </AbsoluteFill>
  );
}
