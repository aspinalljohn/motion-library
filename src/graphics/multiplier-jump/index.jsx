import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeInOut, easeOut, easeIn, lerp, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';

export const meta = {
  slug: 'multiplier-jump',
  name: 'Multiplier Jump',
  category: 'Data',
  kind: 'scene',
  purpose: 'From X to Y in two labelled points: two blocks build to heights that show the ratio and an arc arrow sweeps from one to the other with the multiplier ("3x") riding on it. The curve variant draws a growth line between two endpoint pills over a dotted straight baseline.',
  whenToUse: 'When you state a before/after jump: "we went from $20K to $60K a month", "ACOS dropped from 45% to 18%", "one agent run became fifteen". Use the curve variant over your own footage for a lighter touch.',
  avoid: 'More than two points (use a line or bar chart). Ratios above ~20x in blocks mode (the small block disappears); use the curve variant instead.',
  durationInFrames: 165,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'from', type: '{label: string, value: number, display?: string}', default: '{}', description: 'Starting point. value sets block height and the auto multiplier; display is the text in its pill.'},
    {name: 'to', type: '{label: string, value: number, display?: string}', default: '{}', description: 'End point.'},
    {name: 'multiplier', type: 'string', default: 'auto', description: 'Text on the arc, e.g. "3x". Auto: to/from as "3x", or "-60%" for a drop.'},
    {name: 'variant', type: "'blocks' | 'curve'", default: "'blocks'", description: 'blocks: two proportional blocks with an arc arrow. curve: endpoint pills joined by a growth curve.'},
    {name: 'baseline', type: 'boolean', default: 'true', description: 'Curve variant: dotted straight line between the points, drawn first as the "linear" comparison.'},
    {name: 'areaFill', type: 'boolean', default: 'true', description: 'Curve variant: soft fill under the curve.'},
    {name: 'children', type: 'ReactNode | src', default: 'none', description: 'Optional footage behind the graphic (dimmed). Omit for the branded ground.'},
  ],
  sources: [
    {creator: 'Ali Abdaal', videoId: 'vghv2DLGvVg', t: '6:26', seconds: 386, note: '"1 client" and "15 clients" pills with dots over the speaker; a dotted straight baseline draws first, then a smooth curve draws between them.'},
    {creator: 'Alex Hormozi', videoId: 'pwZJcLZc3_Y', t: '15:10', seconds: 910, note: 'Hand-drawn $20M block builds bottom up, a 3X arrow leads to a taller $60M stack, and a sweeping arc arrow links the two with the arrowhead drawn last.'},
  ],
};

const autoMult = (a, b) => {
  if (!(a > 0) || !(b >= 0)) return '';
  const r = b / a;
  if (r >= 1) return `${r >= 10 ? Math.round(r) : Number(r.toFixed(1))}x`;
  return `-${Math.round((1 - r) * 100)}%`;
};

const cubic = (p0, p1, p2, p3, u) => {
  const v = 1 - u;
  return [
    v * v * v * p0[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u * u * u * p3[0],
    v * v * v * p0[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u * u * u * p3[1],
  ];
};

export default function MultiplierJump({
  theme: th = 'studio', from = {}, to = {}, multiplier, variant = 'blocks', baseline = true, areaFill = true, children,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const s = useTimeScale(5.5);
  const glowy = theme.glow(c.accent) !== 'none';
  const lifted = theme.shadow !== 'none';
  const round = theme.radius.pill > 10;
  const mult = multiplier ?? autoMult(from.value, to.value);
  const fromText = from.display ?? String(from.value ?? '');
  const toText = to.display ?? String(to.value ?? '');

  const bgIn = ramp(t, 0, s(0.35));
  const exit = ramp(t, dur - 0.45, 0.42, easeIn);

  const ground = children ? (
    <AbsoluteFill>
      <Media src={children} />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,.15), rgba(0,0,0,.45))'}} />
    </AbsoluteFill>
  ) : <SceneBackground theme={theme} />;

  const pill = (text, label, {x, y, anchor = 'bottom', k, accent = false}) => (
    <div style={{
      position: 'absolute', left: x, top: y, transform: `translate(-50%, ${anchor === 'bottom' ? '-100%' : '0'}) scale(${Math.max(0, k)})`,
      transformOrigin: anchor === 'bottom' ? '50% 100%' : '50% 0', opacity: Math.min(1, k * 1.6),
      display: 'flex', alignItems: 'baseline', gap: 14, padding: '16px 28px 15px', whiteSpace: 'nowrap',
      background: c.surface, color: accent ? c.accent : c.text,
      border: `${accent ? 2 : Math.max(1, theme.hairline)}px solid ${accent ? c.accent : c.line}`,
      borderRadius: theme.radius.pill, boxShadow: accent && glowy ? `0 0 22px ${c.accent}88` : theme.shadow,
    }}>
      <span style={font(theme, 'display', {fontSize: 52, lineHeight: 1, fontVariantNumeric: 'tabular-nums'})}>{text}</span>
      {label && <span style={font(theme, 'body', {fontSize: 30, lineHeight: 1, fontWeight: 600, color: c.textMuted})}>{label}</span>}
    </div>
  );

  const multChip = (x, y, k) => mult && (
    <div style={font(theme, 'display', {
      position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${Math.max(0, k)}) rotate(-3deg)`,
      padding: '10px 30px 12px', fontSize: 84, lineHeight: 1, whiteSpace: 'nowrap', opacity: Math.min(1, k * 1.6),
      background: c.accent, color: c.onAccent, borderRadius: theme.radius.small,
      boxShadow: glowy ? `0 0 34px ${c.accent}` : lifted ? '0 18px 44px rgba(0,0,0,.4)' : 'none',
    })}>{mult}</div>
  );

  if (variant === 'curve') {
    // Diagonal composition: start low-left, end mid-right (clear of the lower-right corner).
    const P0 = [360, 790], P3 = [1300, 360];
    const dx = P3[0] - P0[0], dy = P0[1] - P3[1];
    const P1 = [P0[0] + dx * 0.55, P0[1] + dy * 0.02];
    const P2 = [P3[0] - dx * 0.2, P3[1] + dy * 0.42];
    const startK = springAt(t, s(0.15), {damping: 13, stiffness: 190, fps});
    const endK = springAt(t, s(0.55), {damping: 13, stiffness: 190, fps});
    const lineK = ramp(t, s(0.6), s(0.7), easeInOut);
    const curveK = ramp(t, s(1.35), s(1.3), easeInOut);
    const chipK = springAt(t, s(2.2), {damping: 12, stiffness: 180, fps});
    const N = 80;
    const pts = Array.from({length: N + 1}, (_, i) => cubic(P0, P1, P2, P3, (i / N) * curveK));
    const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    const [hx, hy] = pts[pts.length - 1];
    const area = `${d} L${hx.toFixed(1)},${P0[1]} Z`;
    const mid = [lerp(P0[0], P3[0], 0.5), lerp(P0[1], P3[1], 0.5)];
    const dotR = 14;
    const dot = (x, y, color, k) => (
      <div style={{position: 'absolute', left: x, top: y, width: dotR * 2, height: dotR * 2, transform: `translate(-50%,-50%) scale(${Math.max(0, k)})`, borderRadius: round ? '50%' : 2, background: color, boxShadow: `0 0 0 5px ${c.bg}${glowy ? `, 0 0 20px ${color}` : ''}`}} />
    );
    return (
      <AbsoluteFill style={{opacity: bgIn * (1 - exit), filter: exit > 0 ? `blur(${exit * 8}px)` : 'none'}}>
        {ground}
        <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          <defs>
            <linearGradient id="mj-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={c.accent} stopOpacity="0.24" />
              <stop offset="1" stopColor={c.accent} stopOpacity="0" />
            </linearGradient>
          </defs>
          {baseline && lineK > 0 && (
            <line x1={P0[0]} y1={P0[1]} x2={lerp(P0[0], P3[0], lineK)} y2={lerp(P0[1], P3[1], lineK)} stroke={c.text} strokeOpacity={0.7}
              strokeWidth={4} strokeDasharray="2 14" strokeLinecap="round" />
          )}
          {areaFill && curveK > 0 && <path d={area} fill="url(#mj-area)" />}
          {curveK > 0 && (
            <path d={d} fill="none" stroke={c.accent} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round"
              style={{filter: glowy ? `drop-shadow(0 0 10px ${c.accent})` : lifted ? 'drop-shadow(0 3px 8px rgba(0,0,0,.35))' : 'none'}} />
          )}
        </svg>
        {dot(P0[0], P0[1], c.textMuted, startK)}
        {dot(P3[0], P3[1], c.accent, endK)}
        {pill(fromText, from.label, {x: P0[0], y: P0[1] - 34, k: startK})}
        {pill(toText, to.label, {x: P3[0], y: P3[1] - 34, k: endK, accent: true})}
        {multChip(mid[0] - 70, mid[1] - 120, chipK)}
      </AbsoluteFill>
    );
  }

  // Blocks variant.
  const base = 840, maxH = 460, bw = 280;
  const fx = 650, tx = 1250;
  const big = Math.max(from.value || 0, to.value || 0, 1e-9);
  const hF = Math.max(26, maxH * (from.value || 0) / big);
  const hT = Math.max(26, maxH * (to.value || 0) / big);
  const baseK = ramp(t, s(0.1), s(0.6), easeInOut);
  const fK = ramp(t, s(0.3), s(0.6), easeInOut);
  const fPill = springAt(t, s(0.75), {damping: 13, stiffness: 190, fps});
  const tK = ramp(t, s(1.15), s(0.8), easeInOut);
  const tPill = springAt(t, s(1.85), {damping: 13, stiffness: 190, fps});
  const arcK = ramp(t, s(2.05), s(0.75), easeInOut);
  const chipK = springAt(t, s(2.35), {damping: 11, stiffness: 190, fps});
  const labK = ramp(t, s(0.35), s(0.4));
  const labTK = ramp(t, s(1.2), s(0.4));

  const pillGap = 26, pillH = 84;
  const fTop = base - hF * fK - pillGap;
  const tTop = base - hT * tK - pillGap;
  const A = [fx, base - hF - pillGap - pillH - 14];
  const B = [tx - 40, base - hT - pillGap - pillH - 14];
  const lift = Math.max(140, (A[1] - B[1]) * 0.2 + 150);
  const C1 = [A[0] + 30, Math.min(A[1], B[1]) - lift];
  const C2 = [B[0] - 120, Math.min(A[1], B[1]) - lift];
  const N = 80;
  const arcPts = Array.from({length: N + 1}, (_, i) => cubic(A, C1, C2, B, (i / N) * arcK));
  const arcD = arcPts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const ang = Math.atan2(B[1] - C2[1], B[0] - C2[0]) * 180 / Math.PI;
  const headK = ramp(t, s(2.05) + s(0.75) * 0.88, s(0.18));
  const peak = cubic(A, C1, C2, B, 0.5);

  const block = (x, h, k, accent) => (
    <div style={{
      position: 'absolute', left: x - bw / 2, top: base - h * k, width: bw, height: h * k, overflow: 'hidden',
      borderRadius: `${theme.radius.small}px ${theme.radius.small}px 0 0`,
      background: accent ? 'transparent' : c.surface2,
      border: `${accent ? 3 : 2}px solid ${accent ? c.accent : c.textDim}`, borderBottom: 'none',
      boxShadow: accent && glowy ? `0 0 30px ${c.accent}55, inset 0 0 30px ${c.accent}33` : 'none',
    }}>
      {accent && <div style={{position: 'absolute', inset: 0, background: c.accent, opacity: 0.16}} />}
      {/* Build lines: horizontal strokes, like a stack being drawn bottom up. */}
      <div style={{position: 'absolute', inset: 0, backgroundImage: `repeating-linear-gradient(0deg, ${accent ? c.accent : c.line} 0 2px, transparent 2px 34px)`, backgroundPosition: 'bottom', opacity: accent ? 0.35 : 0.9}} />
      {accent && <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 8, background: c.accent}} />}
    </div>
  );

  const nameLabel = (text, x, k, accent) => text && (
    <div style={font(theme, 'label', {
      position: 'absolute', left: x, top: base + 30, transform: 'translateX(-50%)', fontSize: 28, whiteSpace: 'nowrap',
      color: accent ? c.text : c.textMuted, opacity: k, maxWidth: 420, overflow: 'hidden', textOverflow: 'ellipsis',
    })}>{text}</div>
  );

  return (
    <AbsoluteFill style={{opacity: bgIn * (1 - exit), filter: exit > 0 ? `blur(${exit * 8}px)` : 'none'}}>
      {ground}
      {/* Ground line */}
      <div style={{position: 'absolute', left: fx - bw / 2 - 90, top: base, height: Math.max(2, theme.hairline * 2), width: (tx - fx + bw + 180) * baseK, background: c.line}} />
      {block(fx, hF, fK, false)}
      {block(tx, hT, tK, true)}
      {nameLabel(from.label, fx, labK, false)}
      {nameLabel(to.label, tx, labTK, true)}
      {pill(fromText, null, {x: fx, y: fTop, k: fPill})}
      {pill(toText, null, {x: tx, y: tTop, k: tPill, accent: true})}
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        {arcK > 0 && (
          <path d={arcD} fill="none" stroke={c.text} strokeOpacity={0.85} strokeWidth={6} strokeLinecap={round ? 'round' : 'butt'} strokeLinejoin="round" />
        )}
        {headK > 0 && (
          <g transform={`translate(${B[0]},${B[1]}) rotate(${ang})`} opacity={headK}>
            <polygon points={`6,0 -26,-17 -26,17`} fill={c.text} fillOpacity={0.9} transform={`scale(${0.6 + 0.4 * headK})`} />
          </g>
        )}
      </svg>
      {multChip(peak[0], peak[1], chipK)}
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <MultiplierJump
      theme={theme}
      from={{label: 'Before agents', value: 20, display: '$20K/mo'}}
      to={{label: 'With agents', value: 60, display: '$60K/mo'}}
    />
  );
}
