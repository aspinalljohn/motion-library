import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeInOut, easeIn, clamp01, prng, useTimeScale} from '../../core/motion.js';
import {resolveTheme, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderFace} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'name-tag-arrow',
  name: 'Name Tag Arrow',
  category: 'Annotations',
  kind: 'overlay',
  purpose: 'Says who or what that is. A two-weight tag (bold name, light role) snaps in beside the subject and a hand-drawn arrow draws itself from the tag to the person or object.',
  whenToUse: 'The first time someone appears in a clip or screenshot ("this is the founder"), or when you point at one thing in a busy frame (a button, a product, a person in a group). Works as a lower-third replacement.',
  avoid: 'Placing the tag over the face or in the lower-right quarter, names longer than about 20 characters, or arrows longer than half the frame (move the tag closer).',
  durationInFrames: 120,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'name', type: 'string', default: "'Maya Chen'", description: 'Bold line: the name.'},
    {name: 'role', type: 'string', default: "''", description: 'Light line under the name: role, company or what it is.'},
    {name: 'position', type: '{x, y}', default: '{x: 330, y: 800}', description: 'Tag centre in px (1920x1080).'},
    {name: 'target', type: '{x, y} | null', default: '{x: 610, y: 500}', description: 'Point the arrow ends at. null hides the arrow.'},
    {name: 'bend', type: 'number', default: '-0.5', description: 'Arrow curvature. Negative bows to the left of the direction of travel (an up-and-over hook), positive to the right; 0 is nearly straight.'},
    {name: 'variant', type: "'plate' | 'plain'", default: "'plate'", description: 'Plate: light tint label with dark text. Plain: text only, light on footage (editorial).'},
    {name: 'rotation', type: 'number', default: '-3', description: 'Tag tilt in degrees (plate only).'},
    {name: 'size', type: 'number', default: '62', description: 'Name font size in px; long names scale down.'},
    {name: 'children', type: 'ReactNode | src', default: 'none', description: 'Optional footage to draw under the tag. Omit to use as a pure overlay.'},
  ],
  sources: [
    {creator: 'Fireship', videoId: 'sPGzM3ktJVE', t: '0:01', seconds: 1, note: 'Cream label with heavy black type pops in bottom-left with a small rotation; a hand-drawn arrow loops up to the speaker\'s head, drawn on over ~0.4s.'},
    {creator: 'ColdFusion', videoId: 'UWvObtGg6Rk', t: '6:38', seconds: 398, note: 'Name in two weights (light + bold) in the empty space beside a portrait; fades up from grey with a ~10px rise and settles to full white.'},
  ],
};

const DESIGN = 4;

const dropShadow = (shadow) => {
  if (!shadow || shadow === 'none') return '';
  return shadow.split(/,(?![^(]*\))/).map((s) => `drop-shadow(${s.trim()})`).join(' ');
};

// Hand-drawn arrow: a cubic curve sampled with a slight wobble.
function arrowPath(a, b, bend, seed) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const c1 = {x: a.x + dx * 0.15 + nx * bend * len * 0.55, y: a.y + dy * 0.15 + ny * bend * len * 0.55};
  const c2 = {x: a.x + dx * 0.7 + nx * bend * len * 0.45, y: a.y + dy * 0.7 + ny * bend * len * 0.45};
  const r = prng(seed);
  const ph = r() * 6.28;
  const N = 36;
  const pts = Array.from({length: N + 1}, (_, i) => {
    const u = i / N;
    const m = 1 - u;
    const x = m * m * m * a.x + 3 * m * m * u * c1.x + 3 * m * u * u * c2.x + u * u * u * b.x;
    const y = m * m * m * a.y + 3 * m * m * u * c1.y + 3 * m * u * u * c2.y + u * u * u * b.y;
    const w = Math.sin(u * 9 + ph) * 1.6 * Math.sin(u * Math.PI);
    return {x: x + nx * w, y: y + ny * w};
  });
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const end = pts[N];
  const prev = pts[N - 3];
  return {d, end, angle: Math.atan2(end.y - prev.y, end.x - prev.x)};
}

export default function NameTagArrow({
  theme: th = 'studio', name = 'Maya Chen', role = '', position = {x: 330, y: 800}, target = {x: 610, y: 500},
  bend = -0.5, variant = 'plate', rotation = -3, size = 62, children,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const S = useTimeScale(DESIGN);
  const plate = variant !== 'plain';

  // Fit: long names scale down so the tag stays under ~620px wide.
  const fsName = Math.min(size, 560 / (Math.max(1, name.length) * 0.6));
  const fsRole = Math.min(fsName * 0.52, 560 / (Math.max(1, role.length) * 0.5));
  const padX = plate ? fsName * 0.42 : 0;
  const padY = plate ? fsName * 0.26 : 0;
  const estW = Math.max(name.length * fsName * 0.6, role.length * fsRole * 0.52) + padX * 2;
  const estH = fsName * 1.05 + (role ? fsRole * 1.45 : 0) + padY * 2;

  // Motion.
  const pop = springAt(t, S(0.05), {damping: 12, stiffness: 230, fps});
  const tagIn = clamp01(pop * 1.5);
  const nameIn = ramp(t, S(0.1), S(0.4));
  const roleIn = ramp(t, S(0.22), S(0.4));
  const draw = ramp(t, S(0.3), S(0.45), easeInOut);
  const head = ramp(t, S(0.72), S(0.14));
  const out = ramp(t, dur - S(0.35), S(0.3), easeIn);

  // Arrow from the tag edge facing the target, stopping short of it.
  let arrow = null;
  if (target) {
    const dx = target.x - position.x;
    const dy = target.y - position.y;
    const hw = estW / 2 + 22;
    const hh = estH / 2 + 22;
    const k = Math.min(hw / Math.max(1e-3, Math.abs(dx)), hh / Math.max(1e-3, Math.abs(dy)));
    const a = {x: position.x + dx * Math.min(1, k), y: position.y + dy * Math.min(1, k)};
    const len = Math.hypot(target.x - a.x, target.y - a.y) || 1;
    const stop = Math.min(26, len * 0.15);
    const b = {x: target.x - ((target.x - a.x) / len) * stop, y: target.y - ((target.y - a.y) / len) * stop};
    arrow = arrowPath(a, b, bend, 5);
  }
  const stroke = Math.max(6, fsName * 0.14);
  const hl = stroke * 3.6;
  const ink = c.text;
  const shadowF = dropShadow(theme.shadow);

  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {children ? <Media src={children} /> : null}
      {arrow && draw > 0 ? (
        <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, overflow: 'visible', opacity: 1 - out, filter: shadowF || 'none'}}>
          <path d={arrow.d} pathLength={1} fill="none" stroke={ink} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round"
            strokeDasharray="1 1" strokeDashoffset={1 - draw} />
          {head > 0 ? [-1, 1].map((s) => {
            const ang = arrow.angle + Math.PI + s * 0.5;
            const L = hl * head;
            return (
              <line key={s} x1={arrow.end.x} y1={arrow.end.y} x2={arrow.end.x + Math.cos(ang) * L} y2={arrow.end.y + Math.sin(ang) * L}
                stroke={ink} strokeWidth={stroke} strokeLinecap="round" />
            );
          }) : null}
        </svg>
      ) : null}
      {tagIn > 0 ? (
        <div style={{
          position: 'absolute', left: position.x, top: position.y,
          transform: `translate(-50%,-50%) translateY(${out * 14}px) rotate(${plate ? rotation - (1 - clamp01(pop)) * 6 : 0}deg) scale(${plate ? 0.8 + 0.2 * pop : 1})`,
          opacity: (plate ? tagIn : 1) * (1 - out),
        }}>
          <div style={{
            background: plate ? c.tints[0] : 'transparent', borderRadius: theme.radius.small, boxShadow: plate ? theme.shadow : 'none',
            padding: `${padY}px ${padX}px ${padY * 1.1}px`, display: 'flex', flexDirection: 'column', alignItems: 'flex-start',
          }}>
            <div style={font(theme, 'display', {
              fontSize: fsName, lineHeight: 1.05, whiteSpace: 'nowrap', textTransform: 'none',
              color: plate ? c.bg : c.text, opacity: plate ? 1 : 0.35 + 0.65 * nameIn,
              transform: plate ? 'none' : `translateY(${(1 - nameIn) * 10}px)`,
              textShadow: plate ? 'none' : '0 2px 18px rgba(0,0,0,.55)',
            })}>{name}</div>
            {role ? (
              <div style={font(theme, 'body', {
                fontSize: fsRole, lineHeight: 1.2, marginTop: fsRole * 0.18, whiteSpace: 'nowrap', fontWeight: 400, textTransform: 'none',
                color: plate ? c.bg : c.textMuted, opacity: (plate ? 0.72 : 1) * roleIn,
                transform: `translateY(${(1 - roleIn) * 8}px)`,
                textShadow: plate ? 'none' : '0 2px 14px rgba(0,0,0,.6)',
              })}>{role}</div>
            ) : null}
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <AbsoluteFill>
      <PlaceholderFace />
      <NameTagArrow theme={theme} name="Maya Chen" role="Head of Ops" position={{x: 300, y: 860}} target={{x: 612, y: 520}} />
    </AbsoluteFill>
  );
}
