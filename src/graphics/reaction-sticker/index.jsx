import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeIn, clamp01, useTimeScale} from '../../core/motion.js';
import {resolveTheme} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'reaction-sticker',
  name: 'Reaction Sticker',
  category: 'Logos & icons',
  kind: 'overlay',
  purpose: 'A die-cut sticker (reaction face, character or logo) slaps onto the frame with a squash and a twist, wobbles while you talk, then pops off. Adds a beat of humour or attitude without leaving the demo.',
  whenToUse: 'On a punchline, a surprise result or a name-drop during a screen demo ("and it just... deleted everything"). One sticker per moment, 2 to 4 seconds.',
  avoid: 'Covering the part of the screen you are explaining, the lower-right corner, or using it more than every minute or two. Real people likenesses need rights.',
  durationInFrames: 105,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'sticker', type: 'ReactNode | src', default: 'wow face', description: 'Cut-out image (transparent PNG/SVG) or node. The outline follows its shape.'},
    {name: 'position', type: '{x, y}', default: '{x: 560, y: 400}', description: 'Sticker centre in px (1920x1080).'},
    {name: 'rotation', type: 'number', default: '-8', description: 'Resting tilt in degrees.'},
    {name: 'size', type: 'number', default: '380', description: 'Sticker size in px.'},
    {name: 'outline', type: 'number', default: 'size * 0.035', description: 'Die-cut border thickness in px.'},
  ],
  sources: [{creator: 'Alex Finn', videoId: 'JxjTNU_nNI8', t: '1:54', seconds: 114, note: 'Outlined cartoon cut-out sticker dropped over the screen demo on a punchline; source is a hard cut, the spring pop and squash are our upgrade.'}],
};

// Placeholder sticker: a big "wow" face. Asset art, not theme colour.
export function WowFace() {
  return (
    <svg viewBox="0 0 200 200" width="100%" height="100%" style={{display: 'block'}}>
      <defs>
        <radialGradient id="rs-face" cx="0.38" cy="0.32" r="0.8">
          <stop offset="0" stopColor="#ffe46b" />
          <stop offset="0.7" stopColor="#ffc531" />
          <stop offset="1" stopColor="#f29a17" />
        </radialGradient>
      </defs>
      <circle cx="100" cy="100" r="92" fill="url(#rs-face)" />
      <path d="M48 52 Q62 38 80 46" fill="none" stroke="#6b3a10" strokeWidth="7" strokeLinecap="round" />
      <path d="M120 46 Q138 38 152 52" fill="none" stroke="#6b3a10" strokeWidth="7" strokeLinecap="round" />
      <ellipse cx="70" cy="82" rx="20" ry="25" fill="#fff" />
      <ellipse cx="130" cy="82" rx="20" ry="25" fill="#fff" />
      <circle cx="73" cy="86" r="10" fill="#2a1a0c" />
      <circle cx="127" cy="86" r="10" fill="#2a1a0c" />
      <circle cx="76" cy="82" r="3.5" fill="#fff" />
      <circle cx="130" cy="82" r="3.5" fill="#fff" />
      <ellipse cx="44" cy="120" rx="13" ry="8" fill="#ff7a59" opacity="0.45" />
      <ellipse cx="156" cy="120" rx="13" ry="8" fill="#ff7a59" opacity="0.45" />
      <ellipse cx="100" cy="142" rx="21" ry="26" fill="#5a2a0e" />
      <ellipse cx="100" cy="152" rx="13" ry="10" fill="#ff6b6b" />
      <path d="M170 34 q8 14 0 22 q-8 -8 0 -22z" fill="#7fd3ff" />
    </svg>
  );
}

// Thick die-cut outline that follows any alpha shape: stacked hard drop-shadows.
const dieCut = (w, color) => {
  const steps = 12;
  return Array.from({length: steps}, (_, i) => {
    const a = (i / steps) * Math.PI * 2;
    return `drop-shadow(${(Math.cos(a) * w).toFixed(2)}px ${(Math.sin(a) * w).toFixed(2)}px 0 ${color})`;
  }).join(' ');
};

// Theme shadow -> drop-shadow filter list.
const dropShadow = (shadow) => {
  if (!shadow || shadow === 'none') return '';
  return shadow.split(/,(?![^(]*\))/).map((s) => `drop-shadow(${s.trim()})`).join(' ');
};

const DESIGN = 3.5;

export default function ReactionSticker({
  theme: th = 'studio', sticker, position = {x: 560, y: 400}, rotation = -8, size = 380, outline,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const S = useTimeScale(DESIGN);
  const ow = outline ?? Math.max(5, size * 0.035);

  // Slap in: spring scale with squash & stretch, twist into its resting tilt.
  const s = springAt(t, 0, {damping: 8, stiffness: 210, fps});
  const k = (s - 1) * 0.7; // >0 overshoot = squash wide, <0 = stretch tall
  const twist = (1 - clamp01(s)) * -22 + (s - 1) * 10;

  // Hold: tiny wobble.
  const settle = ramp(t, S(0.45), S(0.4));
  const wobble = Math.sin(t * 3.6) * 1.6 * settle;
  const breathe = 1 + Math.sin(t * 2.4 + 1) * 0.008 * settle;

  // Pop off: quick swell then collapse.
  const outAt = Math.max(S(0.9), dur - 0.3);
  const out = ramp(t, outAt, 0.26, easeIn);
  const swell = out < 0.3 ? 1 + 0.1 * (out / 0.3) : 1.1 * (1 - (out - 0.3) / 0.7);

  const base = Math.max(0, s) * breathe * (out > 0 ? swell : 1);
  const sx = base * (1 + k);
  const sy = base * (1 - k);
  const rot = rotation + twist + wobble + out * 10;
  if (base <= 0.001) return <AbsoluteFill style={{pointerEvents: 'none'}} />;

  const node = sticker === undefined ? <WowFace /> : sticker;
  const filter = [dieCut(ow, c.text), dropShadow(theme.shadow)].filter(Boolean).join(' ');

  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{
        position: 'absolute', left: position.x - size / 2, top: position.y - size / 2, width: size, height: size,
        transform: `rotate(${rot}deg) scale(${sx}, ${sy})`, transformOrigin: '50% 70%', filter,
      }}>
        <Media src={node} fit="contain" />
      </div>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <AbsoluteFill>
      <PlaceholderScreen variant="app" />
      <ReactionSticker theme={theme} />
    </AbsoluteFill>
  );
}
