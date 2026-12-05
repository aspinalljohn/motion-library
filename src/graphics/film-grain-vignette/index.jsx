import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {useT, useDur, ramp, easeOutExpo, easeIn, life, prng, useTimeScale} from '../../core/motion.js';
import {resolveTheme} from '../../themes/index.jsx';
import {PlaceholderFace} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'film-grain-vignette',
  name: 'Film Grain Vignette',
  category: 'Ambient',
  kind: 'overlay',
  purpose: 'Deterministic animated fine film grain with a soft cinematic edge vignette and optional 2.39:1 letterbox bars that ease in for documentary emphasis.',
  whenToUse: 'Over talking-head story beats, reflections, or narrative B-roll where you want subtle texture and gentle framing.',
  avoid: 'High-detail UI screen recordings where letterbox bars would crop toolbars or grain would soften small text.',
  durationInFrames: 180,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin (sets subtle inner bar hairline).'},
    {name: 'grain', type: 'number', default: '0.38', description: 'Fine grain intensity (0 to 1).'},
    {name: 'vignette', type: 'number', default: '0.6', description: 'Edge vignette darkness (0 to 1).'},
    {name: 'letterbox', type: 'boolean', default: 'true', description: 'Ease in subtle 2.39:1 cinema letterbox bars.'},
    {name: 'seed', type: 'number', default: '42', description: 'Deterministic seed for frame-by-frame grain.'},
  ],
  sources: [
    {creator: 'Motion Library', videoId: 'round3-polish', t: '0:00', seconds: 0, note: 'Deterministic SVG film grain stepped on 2s, soft radial vignette, and eased 2.39:1 letterbox framing.'},
  ],
};

export default function FilmGrainVignette({
  theme: th = 'studio',
  grain = 0.38,
  vignette = 0.6,
  letterbox = true,
  seed = 42,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const frame = useCurrentFrame();
  const t = useT();
  const dur = useDur();
  const ts = useTimeScale(6);
  const {width: W, height: H} = useVideoConfig();
  const u = Math.min(W / 1920, H / 1080);

  const master = life(t, 0, 0.35, Math.max(0.4, dur - 0.35), 0.35);

  // Step grain on 2s (15fps texture cadence) deterministically via prng.
  const step = Math.floor(frame / 2);
  const r = prng(seed * 7919 + step * 104729);
  const turbSeed = Math.floor(r() * 9999) + 1;
  const filterId = `fgv-${theme.id}-${seed}-${step}`;

  // Sparse deterministic micro-stipple specks for photographic depth.
  const specks = [];
  for (let i = 0; i < 36; i++) {
    const sx = r() * 1920;
    const sy = r() * 1080;
    const sr = 0.7 + r() * 1.1;
    const light = r() > 0.45;
    const sop = (0.08 + r() * 0.16) * grain;
    specks.push(
      <circle
        key={i}
        cx={sx}
        cy={sy}
        r={sr}
        fill={light ? '#ffffff' : '#000000'}
        opacity={sop}
      />,
    );
  }

  // 2.39:1 letterbox bars: 1920 / 2.39 = 803.3px -> ~138px top & bottom in 1080p.
  const barIn = ramp(t, ts(0.15), ts(1.05), easeOutExpo);
  const barOut = ramp(t, Math.max(ts(1.2), dur - 0.85), 0.72, easeIn);
  const barFrac = letterbox ? barIn * (1 - barOut) : 0;
  const barH = 138 * barFrac * u;

  const vMid = (vignette * 0.42).toFixed(3);
  const vEdge = (vignette * 0.88).toFixed(3);

  return (
    <AbsoluteFill style={{pointerEvents: 'none', overflow: 'hidden'}}>
      {/* Soft cinematic edge vignette */}
      {vignette > 0 && (
        <AbsoluteFill style={{
          opacity: master,
          background: `radial-gradient(ellipse 76% 72% at 50% 48%, transparent 46%, rgba(0,0,0,${vMid}) 78%, rgba(0,0,0,${vEdge}) 100%)`,
        }} />
      )}

      {/* Deterministic animated fine film grain */}
      {grain > 0 && (
        <AbsoluteFill style={{opacity: master, mixBlendMode: 'overlay'}}>
          <svg width="100%" height="100%" viewBox="0 0 1920 1080" preserveAspectRatio="none" style={{display: 'block'}}>
            <defs>
              <filter id={filterId} x="0%" y="0%" width="100%" height="100%">
                <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="3" stitchTiles="stitch" seed={turbSeed} />
                <feColorMatrix type="saturate" values="0" />
              </filter>
            </defs>
            <rect x={0} y={0} width={1920} height={1080} filter={`url(#${filterId})`} opacity={grain * 0.55} />
            {specks}
          </svg>
        </AbsoluteFill>
      )}

      {/* Optional 2.39:1 cinema letterbox bars */}
      {barH > 0.5 && (
        <>
          <div style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 0,
            height: barH,
            background: '#050506',
            borderBottom: `${theme.hairline * u}px solid ${c.line}`,
          }} />
          <div style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: barH,
            background: '#050506',
            borderTop: `${theme.hairline * u}px solid ${c.line}`,
          }} />
        </>
      )}
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <AbsoluteFill>
      <PlaceholderFace />
      <FilmGrainVignette theme={theme} letterbox />
    </AbsoluteFill>
  );
}
