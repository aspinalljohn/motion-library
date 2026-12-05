import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeIn, prng, useTimeScale} from '../../core/motion.js';
import {resolveTheme} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderFace, PlaceholderLogo} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'logo-orbit',
  name: 'Logo Orbit',
  category: 'Logos & icons',
  kind: 'overlay',
  purpose: 'Surrounds the presenter with the logos of every tool in the video. They pop in one after another and float on their own slow bob, so the frame says "all of these" before you list them.',
  whenToUse: 'Cold-open hooks and intros where you name several tools, agents or apps at once ("I tested all of these..."), or a recap that brings them back.',
  avoid: 'More than 8 logos, wide shots where the head is not centred, or screen recordings. Keep it to 2 to 4 seconds.',
  durationInFrames: 120,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'logos', type: '(ReactNode | src)[]', default: '6 placeholder logos', description: 'Logos to place (4 to 8 work best).'},
    {name: 'seed', type: 'number', default: '7', description: 'Changes the jitter, sizes and bob phases.'},
    {name: 'size', type: 'number', default: '170', description: 'Average logo size in px.'},
    {name: 'positions', type: '{x, y}[] (0..1)', default: 'auto', description: 'Optional custom spots as frame fractions. Auto keeps the face centre and the lower-right quarter clear.'},
    {name: 'stagger', type: 'number', default: '0.09', description: 'Seconds between pop-ins.'},
  ],
  sources: [{creator: 'Riley Brown', videoId: 'bkPkPmwCaU0', t: '0:00', seconds: 0, note: 'Six app-logo stickers scattered around the talking head, each bobbing on its own desynced float.'}],
};

// Spots around a centred head, in balanced order. All stay outside the face
// zone (35-65% x, 15-75% y) and outside the lower-right quarter.
const SLOTS = [
  [0.12, 0.21], [0.86, 0.2], [0.16, 0.54], [0.76, 0.41],
  [0.28, 0.1], [0.71, 0.1], [0.11, 0.84], [0.27, 0.37],
];

// Theme shadow -> CSS drop-shadow filter (follows the alpha of any logo shape).
const dropShadow = (shadow) => {
  if (!shadow || shadow === 'none') return 'none';
  const parts = shadow.split(/,(?![^(]*\))/).map((s) => s.trim()).filter((s) => !s.startsWith('inset'));
  return parts.map((p) => `drop-shadow(${p.replace(/(\d+px\s+\d+px\s+\d+px)\s+-?\d+px/, '$1')})`).join(' ');
};

const DESIGN = 4;

export default function LogoOrbit({theme: th = 'studio', logos, seed = 7, size = 170, positions, stagger = 0.09}) {
  const theme = resolveTheme(th);
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const {width: W, height: H} = useVideoConfig();
  const S = useTimeScale(DESIGN);
  const items = (logos && logos.length ? logos : Array.from({length: 6}, (_, i) => i)).slice(0, 8);
  const r = prng(seed);
  const shadow = dropShadow(theme.shadow);

  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {items.map((logo, i) => {
        const [fx, fy] = positions?.[i] ? [positions[i].x, positions[i].y] : SLOTS[i % SLOTS.length];
        const jx = (r() - 0.5) * 0.03;
        const jy = (r() - 0.5) * 0.03;
        const s = size * (0.78 + r() * 0.44);
        const baseRot = (r() - 0.5) * 18;
        const period = 1.6 + r() * 1.1;
        const period2 = 2.4 + r() * 1.6;
        const phase = r() * Math.PI * 2;
        const phase2 = r() * Math.PI * 2;
        const amp = 8 + r() * 7;

        const inAt = S(i * stagger);
        const pop = springAt(t, inAt, {damping: 10, stiffness: 180, fps});
        const outAt = Math.max(inAt + S(0.6), dur - 0.42 + i * 0.035);
        const out = ramp(t, outAt, 0.2, easeIn);
        const scale = Math.max(0, pop) * (1 - out);
        if (scale <= 0.001) return null;

        const w = (2 * Math.PI) / period;
        const w2 = (2 * Math.PI) / period2;
        const x = (fx + jx) * W + Math.sin(t * w2 + phase2) * amp * 0.7;
        const y = (fy + jy) * H + Math.sin(t * w + phase) * amp;
        const rot = baseRot + Math.sin(t * w2 * 0.8 + phase) * 3 + (1 - Math.min(1, pop)) * -14;
        const node = typeof logo === 'number' ? <PlaceholderLogo index={logo} size="100%" /> : logo;
        return (
          <div key={i} style={{
            position: 'absolute', left: x - s / 2, top: y - s / 2, width: s, height: s,
            transform: `scale(${scale}) rotate(${rot}deg)`, filter: shadow,
          }}>
            <Media src={node} fit="contain" />
          </div>
        );
      })}
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <AbsoluteFill>
      <PlaceholderFace />
      <LogoOrbit theme={theme} logos={[0, 1, 2, 3, 4, 5, 6].map((i) => <PlaceholderLogo key={i} index={i} size="100%" />)} />
    </AbsoluteFill>
  );
}
