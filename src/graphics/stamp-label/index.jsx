import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeIn, easeOut, clamp01, useTimeScale} from '../../core/motion.js';
import {resolveTheme, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'stamp-label',
  name: 'Stamp Label',
  category: 'Annotations',
  kind: 'overlay',
  purpose: 'Flags a claim with a verdict. A rubber stamp thumps down onto the screen with an ink texture, or a placard sign swings up from below, tilted, and holds while you talk.',
  whenToUse: 'When you label what is on screen: "this is my opinion", "verified", "hype", "sponsored", "don\'t do this". Hit it on the word, hold 2 to 3 seconds.',
  avoid: 'More than three words, stamping over the exact detail you are explaining, or using it more than once a minute (it stops meaning anything).',
  durationInFrames: 105,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'text', type: 'string', default: "'Verified'", description: 'The verdict, 1 to 3 words. Rendered in caps; scales down to fit.'},
    {name: 'sub', type: 'string', default: "''", description: 'Optional small line under the verdict (stamp style only), e.g. a date or "by the data".'},
    {name: 'variant', type: "'stamp' | 'sign'", default: "'stamp'", description: 'Stamp: transparent inked outline stamp that thumps down. Sign: solid placard with an inset border that swings up from below and sways.'},
    {name: 'tone', type: "'accent' | 'negative' | 'positive'", default: "'accent'", description: 'Theme colour for the ink or placard.'},
    {name: 'position', type: '{x, y}', default: '{x: 760, y: 400}', description: 'Centre in px (1920x1080). Keep out of the lower-right quarter.'},
    {name: 'rotation', type: 'number', default: '-7', description: 'Resting tilt in degrees.'},
    {name: 'size', type: 'number', default: '120', description: 'Verdict font size in px before fitting.'},
    {name: 'children', type: 'ReactNode | src', default: 'none', description: 'Optional footage to draw under the label. Omit to use as a pure overlay.'},
  ],
  sources: [{creator: 'How Money Works', videoId: 'FhVbxweMaWM', t: '8:02', seconds: 482, note: 'Red "personal opinion" placard with an inset white border slaps up over a diagram with overshoot (1.15 to 1) and a 3 to 6 degree tilt settle, then a small sway; exits down. The ink-stamp variant is our addition.'}],
};

const DESIGN = 3.5;

// Speckled ink: a deterministic turbulence alpha mask (SVG filter as an image).
const inkMask = (seed) => {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='600' height='300'><filter id='f' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='0.55' numOctaves='3' seed='${seed}'/><feColorMatrix type='matrix' values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -7 4.6'/></filter><rect width='600' height='300' filter='url(#f)'/></svg>`;
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
};

export default function StampLabel({
  theme: th = 'studio', text = 'Verified', sub = '', variant = 'stamp', tone = 'accent',
  position = {x: 760, y: 400}, rotation = -7, size = 120, children,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const S = useTimeScale(DESIGN);
  const ink = c[tone] || c.accent;
  const onInk = tone === 'accent' ? c.onAccent : tone === 'positive' ? c.bg : c.text;
  const label = String(text).toUpperCase();
  const chars = Math.max(1, label.length);
  const isSign = variant === 'sign';
  const fs = Math.min(size, (isSign ? 1000 : 900) / (chars * 0.66));
  const outAt = Math.max(S(1), dur - S(0.4));

  let transform = '';
  let opacity = 1;
  let ring = 0;
  if (isSign) {
    // Swing up from below with overshoot, tilt settles, then sways.
    const s = springAt(t, 0, {damping: 11, stiffness: 170, fps});
    const rise = 1 - clamp01(s) + (s > 1 ? -(s - 1) * 0.4 : 0);
    const scale = 1.15 - 0.15 * clamp01(ramp(t, S(0.08), S(0.3)));
    const tilt = rotation + (1 - clamp01(s)) * 9 + (s - 1) * -6;
    const sway = Math.sin(t * 2.3) * 1.1 * ramp(t, S(0.45), S(0.4));
    const drop = ramp(t, outAt, S(0.35), easeIn);
    transform = `translateY(${rise * 640 + drop * 760}px) rotate(${tilt + sway + drop * 6}deg) scale(${scale})`;
    opacity = clamp01(t / S(0.06));
  } else {
    // Thump: falls from large to slightly under-size (accelerating), then springs to rest.
    const fall = ramp(t, 0, S(0.16), easeIn);
    const settle = springAt(t, S(0.16), {damping: 9, stiffness: 260, fps});
    const scale = t < S(0.16) ? 1.75 - 0.79 * fall : 0.96 + 0.04 * settle;
    const tilt = rotation - 9 * (1 - fall);
    const lift = ramp(t, outAt, S(0.3), easeIn);
    transform = `rotate(${tilt}deg) scale(${scale + lift * 0.06})`;
    opacity = Math.min(clamp01(fall * 1.6), 1 - lift);
    ring = t >= S(0.16) ? ramp(t, S(0.16), S(0.45), easeOut) : 0;
  }

  const r = isSign ? theme.radius.card : theme.radius.small;
  const bw = Math.max(5, fs * 0.07);

  const body = isSign ? (
    <div style={{
      position: 'relative', background: ink, borderRadius: r, boxShadow: theme.shadow,
      padding: `${fs * 0.42}px ${fs * 0.62}px`,
    }}>
      <div style={{position: 'absolute', inset: fs * 0.12, border: `${Math.max(3, fs * 0.035)}px solid ${onInk}`, borderRadius: Math.max(0, r - fs * 0.1), opacity: 0.92}} />
      <div style={font(theme, 'display', {position: 'relative', fontSize: fs, lineHeight: 1, color: onInk, whiteSpace: 'nowrap', textTransform: 'uppercase', letterSpacing: '0.02em'})}>{label}</div>
    </div>
  ) : (
    <div style={{
      position: 'relative', padding: `${fs * 0.26}px ${fs * 0.42}px ${sub ? fs * 0.2 : fs * 0.24}px`,
      border: `${bw}px solid ${ink}`, borderRadius: r,
      maskImage: inkMask(7), WebkitMaskImage: inkMask(7), maskSize: 'cover', WebkitMaskSize: 'cover',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
    }}>
      <div style={{position: 'absolute', inset: bw * 0.9, border: `${Math.max(2, bw * 0.4)}px solid ${ink}`, borderRadius: Math.max(0, r - bw)}} />
      <div style={font(theme, 'display', {fontSize: fs, lineHeight: 1, color: ink, whiteSpace: 'nowrap', textTransform: 'uppercase', letterSpacing: '0.04em', padding: `${fs * 0.06}px ${fs * 0.1}px 0`})}>{label}</div>
      {sub ? (
        <div style={font(theme, 'label', {fontSize: Math.max(20, fs * 0.26), color: ink, marginTop: fs * 0.1, whiteSpace: 'nowrap', maxWidth: chars * fs * 0.66, overflow: 'hidden', textOverflow: 'ellipsis'})}>{sub}</div>
      ) : null}
    </div>
  );

  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {children ? <Media src={children} /> : null}
      {t > 0 || isSign ? (
        <div style={{position: 'absolute', left: position.x, top: position.y, transform: 'translate(-50%,-50%)'}}>
          {ring > 0 && ring < 1 ? (
            <div style={{
              position: 'absolute', inset: 0, border: `${Math.max(2, bw * 0.5)}px solid ${ink}`, borderRadius: r,
              transform: `rotate(${rotation}deg) scale(${1 + ring * 0.18})`, opacity: (1 - ring) * 0.55,
            }} />
          ) : null}
          <div style={{transform, transformOrigin: '50% 50%', opacity}}>{body}</div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <AbsoluteFill>
      <PlaceholderScreen variant="doc" mode="dark" />
      <StampLabel theme={theme} text="Verified" sub="tested on 40 runs" position={{x: 600, y: 525}} size={104} />
    </AbsoluteFill>
  );
}
