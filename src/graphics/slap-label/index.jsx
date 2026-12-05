import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeIn, clamp01, useTimeScale} from '../../core/motion.js';
import {resolveTheme, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'slap-label',
  name: 'Slap Label',
  category: 'Text & captions',
  kind: 'overlay',
  purpose: 'Puts the number, year or term on screen at the instant it is said. A tilted flat sticker slaps on with a two-frame overshoot, floats faintly, and pops off.',
  whenToUse: 'On a spoken figure or bit of jargon during a demo or B-roll: "4x faster", "2026", "$385 a month", "RAG". Time `at` to the word. Several in a row work as a rhythm.',
  avoid: 'Sentences (1 to 3 words only), covering the detail being shown, the lower-right quarter, or more than one sticker on screen at a time.',
  durationInFrames: 75,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'text', type: 'string', default: "'4x faster'", description: 'The number, year or term. Scales down to fit.'},
    {name: 'variant', type: "'plate' | 'outline'", default: "'plate'", description: 'Plate: solid tilted rectangle with dark type. Outline: no plate, big coloured type with a heavy dark outline (for busy screenshots).'},
    {name: 'tone', type: "'accent' | number", default: "'accent'", description: "'accent' uses the theme accent; a number picks a theme tint (light pastel)."},
    {name: 'position', type: '{x, y}', default: '{x: 1200, y: 300}', description: 'Centre in px (1920x1080). Keep out of the lower-right quarter.'},
    {name: 'rotation', type: 'number', default: '-5', description: 'Resting tilt in degrees (3 to 6 reads best).'},
    {name: 'size', type: 'number', default: '96', description: 'Font size in px before fitting.'},
    {name: 'at', type: 'number', default: '0', description: 'Seconds into the Sequence when it slaps on (sync to the word).'},
    {name: 'children', type: 'ReactNode | src', default: 'none', description: 'Optional footage to draw under the sticker. Omit to use as a pure overlay.'},
  ],
  sources: [
    {creator: 'Fireship', videoId: 'sPGzM3ktJVE', t: '6:14', seconds: 374, note: 'Rotated solid red plate with heavy black "2026" over busy footage; instant pop with a 2 to 3 frame overshoot, small shadow, holds.'},
    {creator: 'Fireship', videoId: '_uakNjlJ718', t: '3:14', seconds: 194, note: 'Tilted red, cream or green plates naming jargon and time references ("5 weeks ago") right where they are spoken.'},
    {creator: 'Fireship', videoId: '_uakNjlJ718', t: '2:20', seconds: 140, note: 'Yellow outlined lettering "541 pages" tilted over a dark repository page, faint float while it holds.'},
  ],
};

const DESIGN = 2.5;

// Heavy outline around HTML text via stacked hard shadows (works with any font).
const outlineShadow = (w, color) =>
  Array.from({length: 16}, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    return `${(Math.cos(a) * w).toFixed(2)}px ${(Math.sin(a) * w).toFixed(2)}px 0 ${color}`;
  }).join(', ');

export default function SlapLabel({
  theme: th = 'studio', text = '4x faster', variant = 'plate', tone = 'accent',
  position = {x: 1200, y: 300}, rotation = -5, size = 96, at = 0, children,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const S = useTimeScale(DESIGN);
  const fill = tone === 'accent' ? c.accent : c.tints[Number(tone) % c.tints.length];
  const ink = tone === 'accent' ? c.onAccent : c.bg;
  const chars = Math.max(1, String(text).length);
  const fs = Math.min(size, 1000 / (chars * 0.62));

  // Slap: very stiff spring, peak overshoot ~4 frames in, settled by ~8.
  const s = springAt(t, at, {damping: 11, stiffness: 520, fps});
  const tilt = rotation + (1 - clamp01(s)) * 10;
  const live = ramp(t, at + S(0.3), S(0.4));
  const floatY = Math.sin((t - at) * 2.6) * 3 * live;
  const floatR = Math.sin((t - at) * 1.9 + 1) * 0.6 * live;
  // Pop off: brief swell then collapse.
  const out = ramp(t, Math.max(at + S(0.5), dur - S(0.22)), S(0.2), easeIn);
  const swell = out < 0.35 ? 1 + 0.08 * (out / 0.35) : 1.08 * (1 - (out - 0.35) / 0.65);
  const scale = Math.max(0, s) * (out > 0 ? swell : 1);
  if (t < at || scale <= 0.001) return <AbsoluteFill style={{pointerEvents: 'none'}}>{children ? <Media src={children} /> : null}</AbsoluteFill>;

  const plate = variant !== 'outline';
  const label = plate ? (
    <div style={{
      background: fill, borderRadius: Math.min(theme.radius.small, 8), boxShadow: theme.shadow,
      padding: `${fs * 0.14}px ${fs * 0.34}px ${fs * 0.16}px`,
    }}>
      <div style={font(theme, 'display', {fontSize: fs, lineHeight: 1, color: ink, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums'})}>{text}</div>
    </div>
  ) : (
    <div style={font(theme, 'display', {
      fontSize: fs * 1.1, lineHeight: 1, whiteSpace: 'nowrap', color: fill, textTransform: 'uppercase',
      textShadow: `${outlineShadow(Math.max(4, fs * 0.075), c.bg)}, 0 ${fs * 0.12}px 0 ${c.bg}`,
      padding: fs * 0.1,
    })}>{text}</div>
  );

  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {children ? <Media src={children} /> : null}
      <div style={{
        position: 'absolute', left: position.x, top: position.y,
        transform: `translate(-50%,-50%) translateY(${floatY}px) rotate(${tilt + floatR}deg) scale(${scale})`,
      }}>{label}</div>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <AbsoluteFill>
      <PlaceholderScreen variant="dashboard" />
      <SlapLabel theme={theme} text="4x faster" at={0.15} position={{x: 1250, y: 300}} />
    </AbsoluteFill>
  );
}
