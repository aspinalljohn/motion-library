import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, ramp, easeOutExpo, easeIn, useTimeScale} from '../../core/motion.js';
import {resolveTheme, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'versus-labels',
  name: 'Versus Labels',
  category: 'Annotations',
  kind: 'overlay',
  purpose: 'Names each side of a side-by-side demo. Small labels settle in above the two subjects, left then right, and hold for the whole comparison, so the viewer always knows which side is which.',
  whenToUse: 'Any A/B shot: old workflow vs new, tool A vs tool B, before vs after, manual vs automated. Drop it on the cut to the comparison and keep it for the whole shot.',
  avoid: 'Labels longer than two or three words, more than three sides, or footage where the two subjects move around. Not for a single subject (use name-tag-arrow).',
  durationInFrames: 120,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'labels', type: '{text, x, y, tint?}[]', default: 'two labels at 30% / 70% width', description: 'One per subject. x, y (px, 1920x1080) is the point the label marks: the pill sits above it (or below, see placement); a badge is centred on it. text may use \\n for two lines (badge). tint picks a theme tint index.'},
    {name: 'shape', type: "'pill' | 'badge'", default: "'pill'", description: 'Pill: small chip with a pointer caret. Badge: glowing octagon tag for regions and entities.'},
    {name: 'placement', type: "'above' | 'below'", default: "'above'", description: 'Pill side relative to its point.'},
    {name: 'vs', type: 'boolean', default: 'false', description: 'Show a small "vs" chip midway between the first two labels.'},
    {name: 'size', type: 'number', default: '44', description: 'Label font size in px (badge scales from it). Long labels scale down to fit.'},
    {name: 'stagger', type: 'number', default: '0.25', description: 'Seconds between labels (left to right in array order).'},
    {name: 'children', type: 'ReactNode | src', default: 'none', description: 'Optional footage to draw under the labels. Omit to use as a pure overlay.'},
  ],
  sources: [
    {creator: 'Marques Brownlee', videoId: 'hdMszZ2ah5Q', t: '1:54', seconds: 114, note: 'Frosted pills above two laptops in a side-by-side; each fades in from a slight blur with a small downward settle, left then right ~0.25s apart; hold the whole comparison.'},
    {creator: 'Johnny Harris', videoId: '20CgG5pUv9Q', t: '13:14', seconds: 794, note: 'Two glowing polygon badges with two-line labels over map regions; scale 0.85 to 1 with a glow flare, staggered.'},
  ],
};

const DESIGN = 4;

// Octagon (or n-gon) points for the badge, flat top.
const polygon = (n, r, cx, cy) =>
  Array.from({length: n}, (_, i) => {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2 + Math.PI / n;
    return `${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`;
  }).join(' ');

function Pill({theme, text, fill, size, placement}) {
  const c = theme.colors;
  const chars = Math.max(1, text.length);
  const fs = Math.min(size, 520 / (chars * 0.6));
  const caret = Math.round(fs * 0.36);
  const above = placement !== 'below';
  const body = (
    <div style={font(theme, 'display', {
      background: fill, color: c.bg, fontSize: fs, lineHeight: 1, whiteSpace: 'nowrap',
      padding: `${fs * 0.36}px ${fs * 0.62}px ${fs * 0.4}px`, borderRadius: theme.radius.pill > 10 ? fs : theme.radius.pill,
      boxShadow: theme.shadow, textTransform: 'none',
    })}>{text}</div>
  );
  const tip = (
    <svg width={caret * 2} height={caret} viewBox="0 0 2 1" preserveAspectRatio="none" style={{display: 'block', transform: above ? 'none' : 'rotate(180deg)', marginTop: above ? -1 : 0, marginBottom: above ? 0 : -1}}>
      <polygon points="0,0 2,0 1,1" fill={fill} />
    </svg>
  );
  return (
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0}}>
      {above ? <>{body}{tip}</> : <>{tip}{body}</>}
    </div>
  );
}

function Badge({theme, text, fill, size, flare}) {
  const c = theme.colors;
  const lines = String(text).split('\n').slice(0, 2);
  const d = size * 5.6;
  const longest = Math.max(1, ...lines.map((l) => l.length));
  const fs = Math.min(size * 0.95, (d * 0.7) / (longest * 0.58), (d * 0.5) / (lines.length * 1.1));
  const hasGlow = theme.glow(fill) !== 'none';
  const glow = hasGlow ? `drop-shadow(0 0 ${6 + flare * 22}px ${fill}) drop-shadow(0 0 ${2 + flare * 6}px #fff)` : '';
  const shade = theme.shadow !== 'none' ? `drop-shadow(0 ${10 + flare * 6}px ${24 + flare * 10}px rgba(0,0,0,.45))` : '';
  return (
    <div style={{position: 'relative', width: d, height: d, filter: [glow, shade].filter(Boolean).join(' ') || 'none'}}>
      <svg width={d} height={d} viewBox="0 0 100 100" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        <polygon points={polygon(8, 47, 50, 50)} fill={fill} fillOpacity={0.9} />
        <polygon points={polygon(8, 47, 50, 50)} fill="none" stroke={c.bg} strokeOpacity={0.22} strokeWidth={0.8} />
        <polygon points={polygon(8, 41.5, 50, 50)} fill="none" stroke={c.bg} strokeOpacity={0.35} strokeWidth={0.6} />
      </svg>
      <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
        {lines.map((l, i) => (
          <div key={i} style={font(theme, 'display', {fontSize: fs, lineHeight: 1.04, color: c.bg, whiteSpace: 'nowrap', textTransform: 'none'})}>{l}</div>
        ))}
      </div>
    </div>
  );
}

export default function VersusLabels({
  theme: th = 'studio',
  labels = [{text: 'Before', x: 576, y: 300}, {text: 'After', x: 1344, y: 300}],
  shape = 'pill', placement = 'above', vs = false, size = 44, stagger = 0.25, children,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const S = useTimeScale(DESIGN);
  const tints = c.tints || [c.text];
  const defaultTint = [0, 5, 3];
  const items = labels.slice(0, 3);
  const out = ramp(t, dur - S(0.35), S(0.3), easeIn);

  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {children ? <Media src={children} /> : null}
      {items.map((l, i) => {
        const at = S(0.12 + i * stagger);
        const k = ramp(t, at, S(0.4), easeOutExpo);
        if (k <= 0) return null;
        const fill = tints[(l.tint ?? defaultTint[i]) % tints.length];
        const vis = k * (1 - out);
        const blur = (1 - k) * 10 + out * 8;
        const isBadge = shape === 'badge';
        const flare = ramp(t, at, S(0.22)) * (1 - ramp(t, at + S(0.22), S(0.5)));
        const pos = isBadge
          ? 'translate(-50%,-50%)'
          : placement === 'below' ? 'translate(-50%, 0)' : 'translate(-50%,-100%)';
        const move = isBadge
          ? `scale(${0.85 + 0.15 * k})`
          : `translateY(${(placement === 'below' ? 1 : -1) * (1 - k) * 16}px)`;
        return (
          <div key={i} style={{
            position: 'absolute', left: l.x, top: l.y, transform: `${pos} ${move}`, transformOrigin: 'center',
            opacity: vis, filter: blur > 0.1 ? `blur(${blur.toFixed(2)}px)` : 'none',
          }}>
            {isBadge
              ? <Badge theme={theme} text={l.text} fill={fill} size={size} flare={flare} />
              : <Pill theme={theme} text={l.text} fill={fill} size={size} placement={placement} />}
          </div>
        );
      })}
      {vs && items.length >= 2 && (() => {
        const k = ramp(t, S(0.12 + stagger * 2), S(0.35), easeOutExpo);
        const a = items[0];
        const b = items[1];
        const fs = size * 0.62;
        return (
          <div style={font(theme, 'label', {
            position: 'absolute', left: (a.x + b.x) / 2, top: (a.y + b.y) / 2 - (shape === 'badge' || placement === 'below' ? 0 : size * 1.15),
            transform: `translate(-50%,-50%) scale(${0.8 + 0.2 * k})`, opacity: k * (1 - out),
            fontSize: fs, color: c.text, background: c.surface, border: `${theme.hairline}px solid ${c.line}`,
            borderRadius: theme.radius.pill > 10 ? fs : theme.radius.pill, padding: `${fs * 0.42}px ${fs * 0.7}px`, lineHeight: 1,
            boxShadow: theme.shadow,
          })}>vs</div>
        );
      })()}
    </AbsoluteFill>
  );
}

// Example footage: two app windows side by side on a desk-like ground.
function SideBySide() {
  const win = (left, variant, mode, seed) => (
    <div style={{position: 'absolute', left, top: 330, width: 1920 * 0.4, height: 1080 * 0.4, borderRadius: 14, overflow: 'hidden', boxShadow: '0 30px 80px rgba(0,0,0,.55)'}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transform: 'scale(0.4)', transformOrigin: '0 0'}}>
        <PlaceholderScreen variant={variant} mode={mode} seed={seed} />
      </div>
    </div>
  );
  return (
    <AbsoluteFill style={{background: 'linear-gradient(180deg,#2b2f36 0%,#1c1f24 62%,#121417 100%)'}}>
      <AbsoluteFill style={{top: '78%', background: 'linear-gradient(180deg,#3a3d42,#26282c)'}} />
      {win(192, 'doc', 'light', 5)}
      {win(960, 'dashboard', 'dark', 9)}
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <AbsoluteFill>
      <SideBySide />
      <VersusLabels theme={theme} labels={[{text: 'Manual', x: 576, y: 300}, {text: 'Automated', x: 1344, y: 300}]} vs />
    </AbsoluteFill>
  );
}
