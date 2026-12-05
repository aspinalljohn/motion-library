import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeIn, easeInOut, clamp01, useTimeScale} from '../../core/motion.js';
import {resolveTheme, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderFace, PlaceholderLogo} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'logo-pop',
  name: 'Logo Pop',
  category: 'Logos & icons',
  kind: 'overlay',
  purpose: 'Names the tool you are talking about without a cutaway. Its logo pops out of a point beside your head with a small overshoot and a soft ring, drifts while you speak, then snaps away.',
  whenToUse: 'On a talking-head shot the moment you first name a tool, app or model ("so I opened up Relay..."), especially in a cold-open hook.',
  avoid: 'Placing it over your face or in the lower-right corner. More than one logo at a time (use logo-orbit). Logos you have no rights to show.',
  durationInFrames: 120,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'logo', type: 'ReactNode | src', default: '<PlaceholderLogo/>', description: 'Logo image or node.'},
    {name: 'position', type: '{x, y}', default: '{x: 430, y: 340}', description: 'Logo centre in px (1920x1080). Default sits in the upper-left third, beside a centred presenter.'},
    {name: 'size', type: 'number', default: '260', description: 'Logo size in px.'},
    {name: 'label', type: 'string', default: "''", description: 'Optional small name under the logo (1 to 3 words).'},
    {name: 'drift', type: '{x, y}', default: '{x: -36, y: 26}', description: 'How far it floats (px) over the hold.'},
    {name: 'spin', type: 'number', default: '-7', description: 'Degrees it rotates over the hold.'},
    {name: 'ring', type: 'boolean', default: 'true', description: 'Soft glow halo and a one-shot ring on the pop.'},
  ],
  sources: [{creator: 'Riley Brown', videoId: 'd9DXwtHdqgw', t: '0:00', seconds: 0, note: 'Outline app glyph with soft glow scales up from a point beside the presenter, overshoots, then drifts and rotates slowly through the hook.'}],
};

const DESIGN = 4;

export default function LogoPop({
  theme: th = 'studio', logo, position = {x: 430, y: 340}, size = 260, label = '',
  drift = {x: -36, y: 26}, spin = -7, ring = true,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const S = useTimeScale(DESIGN);
  const soft = theme.shadow !== 'none';

  const pop = springAt(t, 0, {damping: 9, stiffness: 190, fps});
  const outAt = Math.max(S(0.8), dur - 0.28);
  const out = ramp(t, outAt, 0.24, easeIn);
  const hold = easeInOut(clamp01(t / Math.max(0.5, outAt)));
  const x = position.x + drift.x * hold;
  const y = position.y + drift.y * hold;
  const rot = spin * hold + (1 - clamp01(pop)) * 18;
  const scale = Math.max(0, pop) * (1 - out);

  const shock = ramp(t, S(0.04), S(0.55));
  const haloIn = ramp(t, 0, S(0.35)) * (1 - out);
  const labelIn = ramp(t, S(0.35), S(0.35)) * (1 - ramp(t, outAt - 0.1, 0.15));

  const logoNode = logo === undefined ? <PlaceholderLogo index={1} size="100%" /> : logo;

  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{position: 'absolute', left: x, top: y, width: 0, height: 0}}>
        {ring && soft && (
          <div style={{
            position: 'absolute', left: -size * 0.95, top: -size * 0.95, width: size * 1.9, height: size * 1.9, borderRadius: '50%',
            background: `radial-gradient(circle, ${c.accent} 0%, transparent 62%)`, opacity: 0.32 * haloIn,
            transform: `scale(${0.6 + 0.4 * haloIn})`,
          }} />
        )}
        {ring && shock > 0 && shock < 1 && (
          <div style={{
            position: 'absolute', left: -size * 0.6, top: -size * 0.6, width: size * 1.2, height: size * 1.2,
            borderRadius: theme.radius.card === 0 ? 0 : '50%',
            border: `${Math.max(theme.hairline * 2, 6 * (1 - shock))}px solid ${c.accent}`,
            opacity: (1 - shock) * 0.9, transform: `scale(${0.4 + shock * 1.0}) rotate(${theme.radius.card === 0 ? 45 : 0}deg)`,
            boxShadow: soft ? `0 0 24px ${c.accent}` : 'none',
          }} />
        )}
        <div style={{
          position: 'absolute', left: -size / 2, top: -size / 2, width: size, height: size,
          transform: `scale(${scale}) rotate(${rot}deg)`,
          filter: soft ? `drop-shadow(0 0 ${size * 0.12}px ${c.accent}66)` : 'none',
        }}>
          <Media src={logoNode} fit="contain" />
        </div>
        {label && (
          <div style={{
            position: 'absolute', left: 0, top: size * 0.62, transform: `translate(-50%, ${(1 - labelIn) * 12}px)`,
            opacity: labelIn, whiteSpace: 'nowrap', maxWidth: 520, overflow: 'hidden', textOverflow: 'ellipsis',
            ...font(theme, 'label', {fontSize: 30, color: c.text}),
            background: c.surface, border: `${theme.hairline}px solid ${c.line}`, borderRadius: theme.radius.pill,
            padding: '10px 22px', boxShadow: theme.shadow,
          }}>{label}</div>
        )}
      </div>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <AbsoluteFill>
      <PlaceholderFace />
      <LogoPop theme={theme} label="Relay" />
    </AbsoluteFill>
  );
}
