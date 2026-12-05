import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, clamp01, easeInOut} from '../../core/motion.js';
import {resolveTheme} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderFace, PlaceholderLogo} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'double-exposure',
  name: 'Double Exposure',
  category: 'Transitions',
  kind: 'wrapper',
  purpose: 'A slow dissolve where both shots hang together as a ghosted, luminous composite for a couple of seconds, each still drifting in on its own slow push. Says "this connects to that" without a word.',
  whenToUse: 'When you link two ideas: a company and the person behind it, a tool and the result it produced, a headline and the face reacting to it. Also to soften a jump between unrelated B-roll in a story section.',
  avoid: 'Fast sections or tutorials where the viewer must read the screen (both shots are half-visible for seconds); use blur-rack or a cut. Never two in a row.',
  durationInFrames: 150,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin. Ground colour shows only if a shot is missing.'},
    {name: 'from', type: 'ReactNode | src', default: 'none', description: 'Outgoing shot.'},
    {name: 'to', type: 'ReactNode | src', default: 'none', description: 'Incoming shot.'},
    {name: 'at', type: 'number | null', default: 'null (centred)', description: 'Seconds when the dissolve starts. Null centres it.'},
    {name: 'duration', type: 'number', default: '2.4', description: 'Seconds the overlap lasts (1.5-3 reads as deliberate).'},
    {name: 'blend', type: "'screen' | 'lighten' | 'normal'", default: "'screen'", description: 'How the incoming shot mixes in: screen = luminous, lighten = only brighter parts show, normal = plain crossfade.'},
    {name: 'glow', type: 'number', default: '0.35', description: 'Extra bloom at the peak of the overlap (0 turns it off).'},
    {name: 'drift', type: 'number', default: '0.06', description: 'Slow push-in on each shot across the whole Sequence (scale gain).'},
    {name: 'soften', type: 'number', default: '3', description: 'Blur (px) the outgoing shot picks up as it fades.'},
    {name: 'tint', type: 'number', default: '0', description: 'Accent-colour wash at the peak (0..0.4); keeps the composite on brand.'},
  ],
  sources: [{creator: 'ColdFusion', videoId: 'UWvObtGg6Rk', t: '1:06', seconds: 66, note: 'Logo wall dissolves into a portrait over ~2-3 s; both stay legible as a ghosted composite and each keeps its own slow push-in.'}],
};

export default function DoubleExposure({
  theme: th = 'studio', from, to, at = null, duration = 2.4, blend = 'screen', glow = 0.35, drift = 0.06, soften = 3, tint = 0,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();

  const d = Math.max(0.3, Math.min(duration, dur * 0.9));
  const a = at == null ? (dur - d) / 2 : Math.max(0, Math.min(at, dur - d));
  const k = clamp01((t - a) / d);
  const e = easeInOut(k);
  const peak = Math.sin(Math.PI * k); // 0 at the ends, 1 in the middle

  // Each shot keeps its own slow push across the whole Sequence, so neither
  // freezes while they overlap.
  const span = Math.max(0.1, dur);
  const fromScale = 1 + drift * clamp01(t / Math.max(0.1, a + d));
  const toScale = 1 + drift * clamp01((t - a) / Math.max(0.1, span - a));

  // Outgoing: holds full until the dissolve, then fades and softens.
  const fromOp = 1 - e;
  const fromBlur = soften * e;
  // Incoming: a luminous (blended) layer carries the overlap, a normal layer
  // takes over in the second half so the end frame is the clean shot.
  const luminous = blend !== 'normal';
  const glowOp = luminous ? clamp01(e * 1.25) : 0;
  const solidOp = luminous ? easeInOut(clamp01((k - 0.45) / 0.55)) : e;

  const ground = <AbsoluteFill style={{background: c.bg2}} />;
  const showFrom = k < 1;
  const showTo = k > 0;

  return (
    <AbsoluteFill style={{backgroundColor: c.bg, overflow: 'hidden'}}>
      {showFrom && (
        <AbsoluteFill style={{
          opacity: luminous ? 1 - easeInOut(clamp01((k - 0.3) / 0.7)) : fromOp,
          transform: `scale(${fromScale.toFixed(4)})`,
          filter: fromBlur > 0.2 ? `blur(${fromBlur.toFixed(2)}px) brightness(${(1 + 0.12 * peak).toFixed(3)})` : 'none',
        }}>
          {from ? <Media src={from} /> : ground}
        </AbsoluteFill>
      )}
      {showTo && luminous && (
        <AbsoluteFill style={{
          opacity: glowOp, mixBlendMode: blend === 'lighten' ? 'lighten' : 'screen',
          transform: `scale(${toScale.toFixed(4)})`,
          filter: glow > 0 && peak > 0.05 ? `brightness(${(1 + glow * 0.5 * peak).toFixed(3)}) contrast(${(1 + glow * 0.25 * peak).toFixed(3)})` : 'none',
        }}>
          {to ? <Media src={to} /> : ground}
        </AbsoluteFill>
      )}
      {showTo && solidOp > 0.001 && (
        <AbsoluteFill style={{opacity: solidOp, transform: `scale(${toScale.toFixed(4)})`}}>
          {to ? <Media src={to} /> : ground}
        </AbsoluteFill>
      )}
      {/* Bloom: a soft lift of the whole composite at the peak of the overlap. */}
      {glow > 0 && peak > 0.02 && (
        <AbsoluteFill style={{background: 'radial-gradient(ellipse 70% 60% at 50% 45%, rgba(255,255,255,.5), transparent 70%)', mixBlendMode: 'soft-light', opacity: glow * peak}} />
      )}
      {tint > 0 && peak > 0.02 && (
        <AbsoluteFill style={{background: c.accent, mixBlendMode: 'soft-light', opacity: Math.min(0.4, tint) * peak}} />
      )}
    </AbsoluteFill>
  );
}

// Example shots: a wall of generic tool logos dissolving into the presenter.
function LogoWall() {
  return (
    <AbsoluteFill style={{background: 'linear-gradient(160deg,#20242c,#0e1014)', alignItems: 'center', justifyContent: 'center'}}>
      <div style={{display: 'grid', gridTemplateColumns: 'repeat(7, 196px)', gap: 52, transform: 'rotate(-4deg) scale(1.08)'}}>
        {Array.from({length: 28}, (_, i) => (
          <div key={i} style={{opacity: 0.5 + ((i * 7) % 5) * 0.12}}><PlaceholderLogo index={i} size={196} /></div>
        ))}
      </div>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return <DoubleExposure theme={theme} from={<LogoWall />} to={<PlaceholderFace />} tint={0.14} />;
}
