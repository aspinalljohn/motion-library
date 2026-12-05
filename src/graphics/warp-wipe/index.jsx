import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, clamp01, lerp, easeOut, easeInOut} from '../../core/motion.js';
import {resolveTheme} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'warp-wipe',
  name: 'Warp Wipe',
  category: 'Transitions',
  kind: 'wrapper',
  purpose: 'A hole punches open in the middle of the outgoing shot and warps it outward around a ring, while the next shot swells out of the hole with a fisheye bulge and settles flat. A quick, energetic card-to-card change.',
  whenToUse: 'Between two document-like shots in a fast section: paper to chart, headline to screenshot, one proof card to the next. Good on a beat or a "but then" turn.',
  avoid: 'Calm or reflective moments (use double-exposure or blur-rack), talking-head to talking-head, or more than one every 20 seconds.',
  durationInFrames: 60,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin. The ground shows in the hole edge and at the warped corners.'},
    {name: 'from', type: 'ReactNode | src', default: 'none', description: 'Outgoing shot.'},
    {name: 'to', type: 'ReactNode | src', default: 'none', description: 'Incoming shot.'},
    {name: 'at', type: 'number | null', default: 'null (centred)', description: 'Seconds when the warp starts. Null centres it.'},
    {name: 'duration', type: 'number', default: '0.8', description: 'Seconds the warp takes.'},
    {name: 'intensity', type: 'number', default: '1', description: 'Strength of the radial warp and bulge (0.3 subtle .. 1.4 heavy).'},
    {name: 'twist', type: 'number', default: '14', description: 'Degrees the outgoing shot swirls near the hole. 0 for a pure radial warp.'},
    {name: 'rings', type: 'number', default: '32', description: 'Warp resolution (number of concentric slices). Lower is cheaper with heavy footage.'},
  ],
  sources: [
    {creator: 'Fireship', videoId: '_uakNjlJ718', t: '0:30', seconds: 30, note: 'Polar warp card wipe: the paper card barrels into a ring around a black hole, the next chart sits small inside it, then swells out with rounded bulging edges and flattens (~0.7 s).'},
    {creator: 'Fireship', videoId: 'sPGzM3ktJVE', t: '2:50', seconds: 170, note: 'Same warp between a meme still and a headline plate; ease-in-out, no sound-dependent timing.'},
  ],
};

// One radial slice: shows `src` scaled and rotated about the centre, visible only
// in the annulus [ra, rb] (px). Many slices with different scales = a radial warp.
// Slices are drawn inner to outer; each one fades in over a feather at its inner
// edge on top of the previous slice (which runs on under it), so the steps blend
// instead of showing hard seams.
function Slice({src, ra, rb, scale, rot, cx, cy}) {
  const f = Math.max(1.5, (rb - ra) * 0.35);
  const a = Math.max(0, ra - f), b = rb + f;
  const mask = ra <= 0.5
    ? `radial-gradient(circle at ${cx}px ${cy}px, #000 ${b}px, transparent ${b + 0.6}px)`
    : `radial-gradient(circle at ${cx}px ${cy}px, transparent ${a}px, #000 ${ra + f}px, #000 ${b}px, transparent ${b + 0.6}px)`;
  return (
    <AbsoluteFill style={{WebkitMaskImage: mask, maskImage: mask}}>
      <AbsoluteFill style={{transform: `rotate(${rot.toFixed(3)}deg) scale(${scale.toFixed(4)})`, transformOrigin: `${cx}px ${cy}px`}}>
        <Media src={src} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export default function WarpWipe({theme: th = 'studio', from, to, at = null, duration = 0.8, intensity = 1, twist = 14, rings = 32}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const {width: W, height: H} = useVideoConfig();
  const cx = W / 2, cy = H / 2;
  const R = Math.hypot(W, H) / 2;

  const d = Math.max(0.15, Math.min(duration, dur * 0.85));
  const a = at == null ? (dur - d) / 2 : Math.max(0, Math.min(at, dur - d));
  const k = clamp01((t - a) / d);
  const ground = <AbsoluteFill style={{background: c.bg2}} />;
  const fromSrc = from || ground;
  const toSrc = to || ground;
  const I = Math.max(0, intensity);

  if (k <= 0) return <AbsoluteFill style={{backgroundColor: c.bg}}><Media src={fromSrc} /></AbsoluteFill>;
  if (k >= 1) return <AbsoluteFill style={{backgroundColor: c.bg}}><Media src={toSrc} /></AbsoluteFill>;

  // The hole opens slowly, then races out past the corners by 80% of the move.
  const open = easeInOut(clamp01(k / 0.8));
  const vr = R * 1.03 * Math.pow(open, 1.25);
  const v = vr / R;
  // Outgoing warp ramps in fast, so the shot visibly bends before the hole is big.
  const w = easeOut(clamp01(k / 0.3)) * I;
  const p = Math.max(0.25, 1 - 0.55 * w);

  const N = Math.max(6, Math.round(rings));
  const out = [];
  // Hole-punch mapping: output radius u samples the source at f(u). Normalise so
  // the band around the frame edge keeps its size: content wraps around the hole
  // instead of the whole shot shrinking away.
  const f = (u) => Math.pow(clamp01((u - v) / Math.max(0.001, 1 - v)), p);
  const uRef = Math.min(0.97, Math.max(v + 0.12, 0.72));
  const gain = Math.min(1, uRef / Math.max(0.05, f(uRef)));
  if (v < 1) {
    for (let i = 0; i < N; i++) {
      const ua = v + (1 - v) * Math.pow(i / N, 1.35);
      const ub = v + (1 - v) * Math.pow((i + 1) / N, 1.35);
      const um = (ua + ub) / 2;
      const us = f(um) * gain;
      const scale = Math.min(14, um / Math.max(0.012, us));
      const rot = twist * w * Math.pow(1 - clamp01((um - v) / Math.max(0.001, 1 - v)), 2);
      out.push(<Slice key={`o${i}`} src={fromSrc} ra={ua * R} rb={i === N - 1 ? R * 1.2 : ub * R} scale={scale} rot={rot} cx={cx} cy={cy} />);
    }
  }

  // Incoming: small inside the hole, bulged like a fisheye, swelling to full size.
  const sIn = lerp(0.2, 1, Math.pow(clamp01(v), 0.75));
  const q = 1 + 0.6 * I * (1 - easeOut(k));
  const M = Math.max(6, Math.round(N * 0.6));
  const inn = [];
  const inR = Math.min(vr, R * 1.2);
  for (let i = 0; i < M; i++) {
    const ua = (inR / R) * Math.pow(i / M, 1.2);
    const ub = (inR / R) * Math.pow((i + 1) / M, 1.2);
    const um = Math.max(0.004, (ua + ub) / 2);
    const x = um / sIn;
    const us = Math.pow(x, q);
    const scale = um / Math.max(0.004, us);
    inn.push(<Slice key={`i${i}`} src={toSrc} ra={ua * R} rb={ub * R} scale={scale} rot={0} cx={cx} cy={cy} />);
  }

  // Dark rim where the hole meets the outgoing shot.
  const rimW = 26 + 40 * (1 - open);
  const rim = `radial-gradient(circle at ${cx}px ${cy}px, transparent ${Math.max(0, vr - rimW)}px, ${c.bg} ${vr}px, transparent ${vr + rimW * 1.6}px)`;

  return (
    <AbsoluteFill style={{backgroundColor: c.bg, overflow: 'hidden'}}>
      {out}
      {inn}
      {v < 1.02 && <AbsoluteFill style={{background: rim, opacity: 0.9}} />}
    </AbsoluteFill>
  );
}

// Example shots: two "document" cards on the skin ground, like a paper and a chart.
function Card({theme, children}) {
  const c = resolveTheme(theme).colors;
  return (
    <AbsoluteFill style={{background: c.bg}}>
      <div style={{position: 'absolute', left: 200, top: 112, width: 1520, height: 855, overflow: 'hidden', borderRadius: resolveTheme(theme).radius.card, boxShadow: resolveTheme(theme).shadow}}>
        <div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transform: `scale(${1520 / 1920})`, transformOrigin: '0 0'}}>{children}</div>
      </div>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <WarpWipe
      theme={theme}
      from={<Card theme={theme}><PlaceholderScreen variant="doc" mode="light" /></Card>}
      to={<Card theme={theme}><PlaceholderScreen variant="dashboard" mode="dark" seed={5} /></Card>}
    />
  );
}
