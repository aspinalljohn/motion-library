import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOut, easeInOut, easeIn, lerp, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';

export const meta = {
  slug: 'divergence-chart',
  name: 'Divergence Chart',
  category: 'Data',
  kind: 'scene',
  purpose: 'One dot splits in two: a flat line for the default path and a curve that bends upward for the better one. The widening gap is the argument, drawn in front of the viewer.',
  whenToUse: 'When you claim a gap will grow: "people who do X will pull away from everyone else", "this compounds". Strong as the thesis in a hook, or as a callback near the end.',
  avoid: 'Real data you need to plot accurately (this is a shape, not a chart of numbers). More than two paths. Statements longer than one short line.',
  durationInFrames: 180,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'startLabel', type: 'string', default: "'2026'", description: 'Axis label under the starting dot.'},
    {name: 'endLabel', type: 'string', default: "'2027'", description: 'Axis label at the right end of the baseline; fades in once the lines are drawn.'},
    {name: 'flatLabel', type: 'string', default: "'Everyone else'", description: 'Label at the tip of the flat, muted line.'},
    {name: 'curveLabel', type: 'string', default: "'Use agents well'", description: 'Label at the tip of the accent curve.'},
    {name: 'statement', type: 'string', default: "''", description: 'Optional one-line statement top-left; words blur in one by one.'},
    {name: 'accentWord', type: 'string', default: "''", description: 'Word (or short phrase) inside the statement to colour with the accent.'},
  ],
  sources: [{creator: 'Riley Brown', videoId: 'bkPkPmwCaU0', t: '0:03', seconds: 3, note: 'Gap curve: one dot splits into a flat grey line and an accelerating coral curve, caption blurs in word by word, camera eases out as the curve grows. Replayed at 4:34.'}],
};

// Exponential bend for the curve (0..1 -> 0..1).
const K = 3.1;
const bend = (u) => (Math.exp(K * u) - 1) / (Math.exp(K) - 1);

const norm = (w) => w.toLowerCase().replace(/[^a-z0-9%$]/g, '');

// Indexes of statement words covered by the accent phrase (first match).
function accentRange(words, accent) {
  const a = (accent || '').split(/\s+/).map(norm).filter(Boolean);
  if (!a.length) return new Set();
  for (let i = 0; i + a.length <= words.length; i++) {
    if (a.every((w, j) => norm(words[i + j]) === w)) return new Set(a.map((_, j) => i + j));
  }
  return new Set();
}

export default function DivergenceChart({
  theme: th = 'studio', startLabel = '2026', endLabel = '2027', flatLabel = 'Everyone else',
  curveLabel = 'Use agents well', statement = '', accentWord = '',
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const s = useTimeScale(6);
  const glowy = theme.glow(c.accent) !== 'none';
  // Small accent text gets a soft glow (neon skins) or a soft lift off busy grounds.
  const lifted = theme.shadow !== 'none';
  const accentText = glowy ? `0 0 16px ${c.accent}` : lifted ? '0 2px 14px rgba(0,0,0,.35)' : 'none';
  const lineFx = glowy ? `drop-shadow(0 0 10px ${c.accent})` : lifted ? 'drop-shadow(0 2px 6px rgba(0,0,0,.35))' : 'none';

  // Geometry (1920x1080). The bottom-right corner stays clear for a face cam.
  const x0 = 230, x1 = 1230, y0 = 770, yFlat = 752, yTop = 300;
  const baseY = 836, baseEnd = x1 + 90;

  // Timeline (design seconds, compressed for short Sequences).
  const bgIn = ramp(t, 0, s(0.35));
  const baseIn = ramp(t, s(0.1), s(0.7), easeInOut);
  const dotPop = springAt(t, s(0.2), {damping: 13, stiffness: 200, fps});
  const splitAt = s(0.75);
  const split = springAt(t, splitAt, {damping: 14, stiffness: 220, fps});
  const p = ramp(t, s(0.85), s(2.5), easeInOut);
  const labelsIn = ramp(t, s(1.0), s(0.45));
  const endIn = ramp(t, s(2.9), s(0.45));
  const cam = lerp(1.38, 1, ramp(t, s(0.5), s(3.1), easeInOut));
  const exit = ramp(t, dur - 0.5, 0.45, easeIn);

  // Path points up to progress p.
  const N = 90;
  const pts = [];
  for (let i = 0; i <= N; i++) {
    const u = (i / N) * p;
    pts.push([lerp(x0, x1, u), y0 - (y0 - yTop) * bend(u)]);
  }
  const curveD = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const fx = lerp(x0, x1, p), fy = lerp(y0, yFlat, p);
  const [cx, cy] = pts[pts.length - 1];
  const curveLabelY = Math.min(cy, fy - 62);

  const dotR = 13;
  const round = theme.radius.pill > 10;
  const Dot = ({x, y, color, scale = 1}) => (
    <div style={{
      position: 'absolute', left: x, top: y, width: dotR * 2, height: dotR * 2,
      transform: `translate(-50%,-50%) scale(${Math.max(0, scale)})`,
      borderRadius: round ? '50%' : 3, background: color,
      boxShadow: `0 0 0 5px ${c.bg}${glowy && color === c.accent ? `, 0 0 22px ${c.accent}` : ''}`,
    }} />
  );

  const tipLabel = (text, x, y, color, extra = {}) => (
    <div style={font(theme, 'body', {
      position: 'absolute', left: x + 30, top: y, transform: 'translateY(-50%)', maxWidth: 400,
      fontSize: 46, fontWeight: 700, color, textShadow: lifted && !glowy ? '0 2px 14px rgba(0,0,0,.35)' : 'none', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
      opacity: labelsIn, ...extra,
    })}>{text}</div>
  );

  // Statement: words blur in one by one.
  const words = statement ? statement.split(/\s+/).filter(Boolean) : [];
  const acc = accentRange(words, accentWord);
  const stFs = Math.max(36, Math.min(60, 1080 / Math.max(1, statement.length * 0.52)));

  return (
    <AbsoluteFill style={{opacity: bgIn * (1 - exit), filter: exit > 0 ? `blur(${exit * 8}px)` : 'none'}}>
      <SceneBackground theme={theme} />

      {words.length > 0 && (
        <div style={font(theme, 'display', {
          position: 'absolute', left: 160, top: 112, width: 1080, fontSize: stFs, lineHeight: 1.18, color: c.text,
          display: 'flex', flexWrap: 'wrap', columnGap: stFs * 0.28,
        })}>
          {words.map((w, i) => {
            const k = ramp(t, s(0.35 + i * 0.13), s(0.4), easeOut);
            const isAcc = acc.has(i);
            return (
              <span key={i} style={{
                opacity: k, filter: k < 1 ? `blur(${(1 - k) * 14}px)` : 'none', transform: `translateY(${(1 - k) * 10}px)`,
                display: 'inline-block', color: isAcc ? c.accent : c.text, textShadow: isAcc ? accentText : 'none',
              }}>{w}</span>
            );
          })}
        </div>
      )}

      {/* Camera: starts pushed in on the start dot, eases out as the curve grows. */}
      <AbsoluteFill style={{transform: `scale(${cam})`, transformOrigin: `${x0}px ${y0}px`}}>
        {/* Baseline */}
        <div style={{position: 'absolute', left: x0 - 20, top: baseY, height: Math.max(2, theme.hairline * 2), width: (baseEnd - x0 + 20) * baseIn, background: c.line}} />
        <div style={font(theme, 'label', {position: 'absolute', left: x0 - 20, top: baseY + 24, fontSize: 32, color: c.textMuted, opacity: baseIn, letterSpacing: '0.06em'})}>{startLabel}</div>
        {endLabel && (
          <div style={font(theme, 'label', {position: 'absolute', right: 1920 - baseEnd, top: baseY + 24, fontSize: 32, color: c.textMuted, opacity: endIn, transform: `translateY(${(1 - endIn) * 10}px)`, letterSpacing: '0.06em'})}>{endLabel}</div>
        )}

        {/* Lines */}
        <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          {p > 0 && (
            <>
              <line x1={x0} y1={y0} x2={fx} y2={fy} stroke={c.textMuted} strokeWidth={6} strokeLinecap="round" />
              <path d={curveD} fill="none" stroke={c.accent} strokeWidth={6.5} strokeLinecap="round" strokeLinejoin="round"
                style={{filter: lineFx}} />
            </>
          )}
        </svg>

        {/* Origin dot, then the two travelling dots that split from it. */}
        <Dot x={x0} y={y0} color={c.text} scale={dotPop} />
        {t >= splitAt && (
          <>
            <Dot x={fx} y={fy} color={c.textMuted} scale={split} />
            <Dot x={cx} y={cy} color={c.accent} scale={split} />
          </>
        )}

        {tipLabel(flatLabel, fx, fy, c.textMuted)}
        {tipLabel(curveLabel, cx, curveLabelY, c.accent, {textShadow: accentText})}
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <DivergenceChart
      theme={theme}
      startLabel="2026"
      endLabel="2027"
      flatLabel="Everyone else"
      curveLabel="Use agents well"
      statement="In a year the gap gets massive"
      accentWord="massive"
    />
  );
}
