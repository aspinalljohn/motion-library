import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, ramp, easeIn, easeOut, easeInOut} from '../../core/motion.js';
import {resolveTheme} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderScreen, PlaceholderClip} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'blur-rack',
  name: 'Blur Rack',
  category: 'Transitions',
  kind: 'wrapper',
  purpose: 'A rack-focus dissolve: the outgoing shot defocuses and dims while the incoming one arrives soft and pulls sharp with a gentle scale drift. Joins two shots without a hard edge.',
  whenToUse: 'Soft connective tissue: between montage clips, from a graphic back to footage, or into a reflective beat ("but here is the thing"). Works between shots that have nothing in common.',
  avoid: 'Spatial moves between two views of the same task (use push-slide), or more than two in a row; it starts to feel like a dream sequence.',
  durationInFrames: 90,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin. Ground colour shows at the blurred edges.'},
    {name: 'from', type: 'ReactNode | src', default: 'none', description: 'Outgoing shot.'},
    {name: 'to', type: 'ReactNode | src', default: 'none', description: 'Incoming shot.'},
    {name: 'at', type: 'number | null', default: 'null (centred)', description: 'Seconds when the rack starts. Null centres it.'},
    {name: 'duration', type: 'number', default: '0.4', description: 'Seconds the rack takes.'},
    {name: 'blur', type: 'number', default: '26', description: 'Peak blur in px (1080p).'},
    {name: 'dim', type: 'number', default: '0.22', description: 'How much the outgoing shot darkens (0..1).'},
    {name: 'drift', type: 'number', default: '0.05', description: 'Scale drift on the incoming shot (settles over ~2x duration).'},
  ],
  sources: [{creator: 'Riley Brown', videoId: 'XQfbNtp67OE', t: '0:26', seconds: 26, note: 'Shots blur out and dim, the next arrives blurred and racks into focus over 2-4 frames, sometimes with a slight scale drift.'}],
};

export default function BlurRack({theme: th = 'studio', from, to, at = null, duration = 0.4, blur = 26, dim = 0.22, drift = 0.05}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();

  const d = Math.max(0.1, Math.min(duration, dur * 0.8));
  const a = at == null ? (dur - d) / 2 : Math.max(0, Math.min(at, dur - d));

  // Outgoing defocuses and dims over the first 60%; incoming fades in across
  // the middle and racks sharp by the end. Outgoing stays opaque underneath,
  // so the dissolve never dips through to the ground.
  const outB = ramp(t, a, d * 0.6, easeIn);
  const inOp = ramp(t, a + d * 0.25, d * 0.45, easeInOut);
  const inB = 1 - ramp(t, a + d * 0.3, d * 0.7, easeOut);
  const settle = ramp(t, a + d * 0.25, d * 2.2, easeOut);

  // Scale up a touch while blurred so soft edges never show the ground.
  const cover = (b) => 1 + (b * blur) / 520;
  const outBlur = outB * blur;
  const inBlur = t < a + d * 0.25 ? blur : inB * blur;
  const inScale = (1 + drift * (1 - settle)) * cover(inBlur / blur);
  const outScale = (1 + drift * 0.4 * outB) * cover(outB);

  const ground = <AbsoluteFill style={{background: c.bg2}} />;
  const showOut = inOp < 1;
  const showIn = t >= a + d * 0.25;

  return (
    <AbsoluteFill style={{backgroundColor: c.bg, overflow: 'hidden'}}>
      {showOut && (
        <AbsoluteFill style={{filter: outB > 0.001 ? `blur(${outBlur.toFixed(2)}px) brightness(${(1 - dim * outB).toFixed(3)})` : 'none', transform: `scale(${outScale})`}}>
          {from ? <Media src={from} /> : ground}
        </AbsoluteFill>
      )}
      {showIn && (
        <AbsoluteFill style={{opacity: inOp, filter: inBlur > 0.3 ? `blur(${inBlur.toFixed(2)}px) brightness(${(1 - dim * 0.5 * inB).toFixed(3)})` : 'none', transform: `scale(${inScale})`}}>
          {to ? <Media src={to} /> : ground}
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return <BlurRack theme={theme} from={<PlaceholderScreen variant="dashboard" mode="light" />} to={<PlaceholderClip index={4} />} />;
}
