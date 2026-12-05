import React, {useId} from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, ramp, easeIn, easeOut} from '../../core/motion.js';
import {resolveTheme} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderScreen, PlaceholderClip} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'smear-wipe',
  name: 'Smear Wipe',
  category: 'Transitions',
  kind: 'wrapper',
  purpose: 'The next page streaks in with a heavy vertical smear (stretched, blurred, slit-scan stripes of its own pixels) and snaps sharp a few frames later. In montage mode it flashes through a stack of pages to show volume and speed.',
  whenToUse: 'Rapid-fire proof in a hook or recap: "it wrote 40 pages", "here is everything it built", flipping through docs, slides or screenshots faster than the viewer can read them.',
  avoid: 'Pages the viewer needs to read (hold them with a proof card instead), talking-head footage, or calm explainer sections.',
  durationInFrames: 90,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin. Ground colour shows behind the smear.'},
    {name: 'from', type: 'ReactNode | src', default: 'none', description: 'Outgoing shot. In montage mode it is shown first, without an entrance smear.'},
    {name: 'to', type: 'ReactNode | src', default: 'none', description: 'Incoming shot. In montage mode it is shown last.'},
    {name: 'pages', type: 'Array<ReactNode | src>', default: '[]', description: 'Montage mode: flashes through each page with a smear between them.'},
    {name: 'hold', type: 'number', default: '0.5', description: 'Montage mode: seconds each page holds (shrinks to fit a shorter Sequence).'},
    {name: 'at', type: 'number | null', default: 'null (centred)', description: 'Single mode: seconds when the smear starts.'},
    {name: 'duration', type: 'number', default: '0.32', description: 'Seconds per smear, including the resolve.'},
    {name: 'resolve', type: 'number', default: '0.12', description: 'Seconds the incoming page takes to go from smeared to sharp.'},
    {name: 'direction', type: "'up' | 'down'", default: "'up'", description: 'Way the pages travel.'},
    {name: 'intensity', type: 'number', default: '1', description: 'Smear strength (blur, stretch and streak length).'},
  ],
  sources: [{creator: 'Riley Brown', videoId: 'XQfbNtp67OE', t: '0:28', seconds: 28, note: 'Report pages flash by in the cold open; each enters as vertical streaks of its own content, resolves sharp in ~2 frames, holds 0.3-0.5 s.'}],
};

// Vertical Gaussian blur through an SVG filter (CSS blur() is isotropic).
function DirBlur({y = 0, children}) {
  const id = `smearblur${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const on = y > 0.4;
  return (
    <>
      {on && (
        <svg width="0" height="0" style={{position: 'absolute'}}>
          <filter id={id} x="0%" y="-10%" width="100%" height="120%" colorInterpolationFilters="sRGB">
            <feGaussianBlur stdDeviation={`0 ${y.toFixed(2)}`} />
          </filter>
        </svg>
      )}
      <AbsoluteFill style={{filter: on ? `url(#${id})` : 'none'}}>{children}</AbsoluteFill>
    </>
  );
}

// One page at smear amount s (0 sharp .. 1 fully smeared), offset y px.
// Three layers: the page stretched on Y, a slit-scan copy (one thin band of
// the page stretched ~35x so its pixels become vertical streaks), and a
// vertical blur over both. As s falls the streaks collapse back into the page.
function SmearPage({src, s, y, opacity, band, intensity, c}) {
  if (opacity <= 0.001) return null;
  const k = Math.max(0, s) * intensity;
  const page = src ? <Media src={src} /> : <AbsoluteFill style={{background: c.bg2}} />;
  return (
    <AbsoluteFill style={{opacity, transform: `translate3d(0,${y}px,0)`}}>
      <DirBlur y={k * 46}>
        <AbsoluteFill style={{overflow: 'hidden'}}>
          <AbsoluteFill style={{transform: `scaleY(${1 + k * 0.9})`, transformOrigin: `50% ${band * 100}%`}}>{page}</AbsoluteFill>
          {k > 0.02 && (
            <AbsoluteFill style={{opacity: Math.min(1, k * 1.6), transform: `scaleY(${1 + k * 40})`, transformOrigin: `50% ${band * 100}%`}}>{page}</AbsoluteFill>
          )}
        </AbsoluteFill>
      </DirBlur>
    </AbsoluteFill>
  );
}

export default function SmearWipe({
  theme: th = 'studio', from, to, pages = [], hold = 0.5, at = null, duration = 0.32, resolve = 0.12, direction = 'up', intensity = 1,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const {height: H} = useVideoConfig();
  const dirSign = direction === 'down' ? -1 : 1; // +1: pages travel upward

  const montage = pages && pages.length > 0;
  const d = Math.max(0.1, Math.min(duration, dur * 0.8));
  const res = Math.min(resolve, d * 0.6);
  const travel = d - res; // smear-in phase before the resolve

  // Build the item list and the start time of each smear (items[i] smears in at starts[i]).
  let items;
  let starts;
  if (montage) {
    items = [from, ...pages, to].filter((x) => x != null);
    const n = items.length;
    const h = Math.max(d + 0.05, Math.min(hold, dur / n));
    // Without a `from`, the first page smears in at t=0 over the ground.
    starts = items.map((_, i) => (i === 0 ? (from != null ? -Infinity : 0) : i * h - travel * 0.5));
  } else {
    items = [from, to];
    const a = at == null ? (dur - d) / 2 : Math.max(0, Math.min(at, dur - d));
    starts = [-Infinity, a];
  }

  // Current smear index = last start <= t.
  let k = 0;
  for (let i = 0; i < starts.length; i++) if (t >= starts[i]) k = i;
  const s0 = starts[k];
  const local = t - s0;
  const inTransition = Number.isFinite(s0) && local < d;

  // The slit (the row that becomes streaks) scans down the page during the
  // smear, so the stripes shimmer frame to frame like a real slit-scan.
  const scan = 0.25 * (local / d);
  const bandFor = (i) => ([0.28, 0.55, 0.62, 0.36, 0.5][i % 5] + scan) % 1;

  if (!inTransition) {
    return (
      <AbsoluteFill style={{backgroundColor: c.bg, overflow: 'hidden'}}>
        {items[k] ? <Media src={items[k]} /> : <AbsoluteFill style={{background: c.bg2}} />}
      </AbsoluteFill>
    );
  }

  // Outgoing: smear builds fast while the page accelerates up and out.
  const outS = ramp(local, 0, travel * 0.5, easeOut);
  const outY = -dirSign * ramp(local, 0, travel, easeIn) * H * 0.5;
  const outOp = 1 - ramp(local, travel * 0.75, travel * 0.25);
  // Incoming: rises from below fully smeared, lands, then resolves sharp.
  const enter = ramp(local, travel * 0.12, travel * 0.88, easeOut);
  const inY = dirSign * (1 - enter) * H * 0.6;
  const inS = 1 - ramp(local, travel * 0.7, res + travel * 0.3, easeOut);
  const inOp = ramp(local, travel * 0.08, travel * 0.15);

  return (
    <AbsoluteFill style={{backgroundColor: c.bg, overflow: 'hidden'}}>
      {k > 0 && <SmearPage src={items[k - 1]} s={outS} y={outY} opacity={outOp} band={bandFor(k - 1)} intensity={intensity} c={c} />}
      <SmearPage src={items[k]} s={inS} y={inY} opacity={inOp} band={bandFor(k)} intensity={intensity} c={c} />
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <SmearWipe
      theme={theme}
      hold={0.75}
      pages={[
        <PlaceholderScreen key="a" variant="doc" mode="light" seed={4} />,
        <PlaceholderClip key="b" index={3} />,
        <PlaceholderScreen key="c" variant="dashboard" mode="dark" seed={9} />,
        <PlaceholderScreen key="d" variant="doc" mode="dark" seed={12} />,
      ]}
    />
  );
}
