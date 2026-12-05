import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOut, easeInOut, lerp, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderFace} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'benchmark-bars',
  name: 'Benchmark Bars',
  category: 'Data',
  kind: 'scene',
  purpose: 'A diagonal wipe cuts from footage to a dark ranked bar chart. The new items glow in the accent colour while older reference rows stay muted, and each score counts up inside its bar end.',
  whenToUse: 'When you share test results or a ranking: "the new model scores 34K, the old one 25K". Reach for it right after the speaker says "here are the numbers" in a review or comparison.',
  avoid: 'More than 6 rows, or values nobody can verify. Trends over time (use line-race). A single number (use count-up-stat).',
  durationInFrames: 180,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'title', type: 'string', default: "''", description: 'Test name in the outlined chip at the top (1 to 3 words).'},
    {name: 'rows', type: '{label, value, tag?, highlight?}[]', default: '[]', description: 'Up to 6 rows in display order (usually ranked). tag is a small outlined chip above the label (version, size). highlight draws the row in the accent with a glow.'},
    {name: 'max', type: 'number', default: 'largest value', description: 'Value that fills the full bar width.'},
    {name: 'prefix', type: 'string', default: "''", description: 'Before each value, e.g. "$".'},
    {name: 'suffix', type: 'string', default: "''", description: 'After each value, e.g. " ms", "%".'},
    {name: 'decimals', type: 'number', default: '0', description: 'Decimal places on the values.'},
    {name: 'behind', type: 'ReactNode | src', default: 'none (transparent)', description: 'Footage the wipe cuts away from and back to. Omit in an edit so the track below shows through the wipe.'},
    {name: 'wipe', type: 'boolean', default: 'true', description: 'Diagonal wipe in and out. false fades instead.'},
  ],
  sources: [{creator: 'Marques Brownlee', videoId: 'hdMszZ2ah5Q', t: '6:22', seconds: 382, note: 'Geekbench chart: hard diagonal wipe from the footage to a black stage, outlined test chip, two glowing red bars for the new models, grey bars for older ones, score inside the bar end; reverse wipe out.'}],
};

const W = 1920, H = 1080;
const K = 0.62; // slope of the wipe edge ("\" direction)
const C_START = H + 40, C_END = -K * W - 40;

// Clip the frame rectangle by half-planes a*x + b*y >= c (Sutherland-Hodgman).
function clipRect(planes) {
  let poly = [[0, 0], [W, 0], [W, H], [0, H]];
  for (const [a, b, c] of planes) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const P = poly[i], Q = poly[(i + 1) % poly.length];
      const fp = a * P[0] + b * P[1] - c, fq = a * Q[0] + b * Q[1] - c;
      if (fp >= 0) out.push(P);
      if ((fp >= 0) !== (fq >= 0)) {
        const u = fp / (fp - fq);
        out.push([P[0] + (Q[0] - P[0]) * u, P[1] + (Q[1] - P[1]) * u]);
      }
    }
    poly = out;
    if (!poly.length) break;
  }
  return poly.length >= 3
    ? `polygon(${poly.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`
    : 'polygon(0px 0px,0px 0px,0px 0px)';
}

const fmt = (v, d) => v.toLocaleString('en-US', {minimumFractionDigits: d, maximumFractionDigits: d});

export default function BenchmarkBars({
  theme: th = 'studio', title = '', rows = [], max, prefix = '', suffix = '', decimals = 0, behind, wipe = true,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const s = useTimeScale(6);
  const list = rows.slice(0, 6);
  const n = Math.max(1, list.length);
  const top = Math.max(1e-9, max ?? Math.max(...list.map((r) => r.value), 1));
  const glowy = theme.glow(c.accent) !== 'none';
  const flat = theme.shadow === 'none';

  // Timeline.
  const wipeIn = wipe ? ramp(t, 0, s(0.42), easeInOut) : 1;
  const wipeOut = wipe ? ramp(t, dur - 0.48, 0.42, easeInOut) : 0;
  const fade = wipe ? 1 : ramp(t, 0, 0.3) * (1 - ramp(t, dur - 0.4, 0.35));
  const chipIn = ramp(t, s(0.3), s(0.4));
  const barsAt = s(0.5);
  const gap = s(0.17);
  const grow = s(0.55);
  const push = lerp(1, 1.035, ramp(t, s(0.3), dur, (x) => x));

  // Layout: rows stay above y=800 so the lower-right corner is clear.
  const bandTop = title ? 262 : 200, bandBot = 832;
  const pitch = Math.min(150, (bandBot - bandTop) / n);
  const barH = Math.round(pitch * 0.6);
  const labelR = 600, barX = 640, barMax = 880;
  const blockH = pitch * n;
  const y0 = bandTop + (bandBot - bandTop - blockH) / 2;
  const hasTags = list.some((r) => r.tag);
  const r = Math.min(theme.radius.small, barH * 0.16);
  // Keep the lower-right 25% clear: if a row that sits below y=810 would reach
  // past x=1430, shrink every bar by the same factor (proportions hold).
  const lowRows = list.filter((_, i) => y0 + pitch * i + pitch / 2 + barH / 2 > 810);
  const lowMax = Math.max(0, ...lowRows.map((row) => row.value / top));
  const barLen = lowMax > 0 ? Math.min(barMax, (1430 - barX) / lowMax) : barMax;

  // Clip paths for the wipe: revealed region is y - K*x >= cIn; on exit the
  // footage returns from the same corner (y - K*x <= cOut).
  const cIn = lerp(C_START, C_END, wipeIn);
  const cOut = lerp(C_START, C_END, wipeOut);
  const planes = [];
  if (wipeIn < 1) planes.push([-K, 1, cIn]);
  if (wipeOut > 0) planes.push([K, -1, -cOut]);
  const clip = planes.length ? clipRect(planes) : 'none';
  const edgeOn = (wipeIn > 0 && wipeIn < 1) || (wipeOut > 0 && wipeOut < 1);
  const edgeC = wipeIn < 1 ? cIn : cOut;
  const edgeClip = clipRect([[-K, 1, edgeC - 9], [K, -1, -(edgeC + 9)]]);

  return (
    <AbsoluteFill>
      {behind != null && (wipeIn < 1 || wipeOut > 0 || !wipe) && (
        <AbsoluteFill><Media src={behind} /></AbsoluteFill>
      )}
      <AbsoluteFill style={{clipPath: clip, WebkitClipPath: clip, opacity: fade}}>
        <SceneBackground theme={theme} dim={0.25} />
        <AbsoluteFill style={{transform: `scale(${push})`, transformOrigin: '42% 50%'}}>
          {title && (
            <div style={{position: 'absolute', left: 0, right: 0, top: 150, display: 'flex', justifyContent: 'center', opacity: chipIn, transform: `translateY(${(1 - chipIn) * 10}px)`}}>
              <div style={font(theme, 'label', {
                fontSize: 28, color: c.text, padding: '12px 26px', borderRadius: theme.radius.small,
                border: `${Math.max(2, theme.hairline * 2)}px solid ${c.textMuted}`, whiteSpace: 'nowrap', maxWidth: 900, overflow: 'hidden', textOverflow: 'ellipsis',
              })}>{title}</div>
            </div>
          )}

          {list.map((row, i) => {
            const st = barsAt + i * gap;
            const g = ramp(t, st, grow, easeOut);
            const labIn = ramp(t, st - s(0.12), s(0.35));
            const hi = !!row.highlight;
            const w = Math.max(0, (row.value / top) * barLen);
            const cy = y0 + pitch * i + pitch / 2;
            const shown = row.value * g;
            const text = `${prefix}${fmt(shown, decimals)}${suffix}`;
            const finalText = `${prefix}${fmt(row.value, decimals)}${suffix}`;
            const vfs = Math.min(46, barH * 0.5);
            const inside = w * g > finalText.length * vfs * 0.62 + 48;
            const fill = hi ? c.accent : c.textDim;
            const ink = hi ? c.onAccent : c.bg;
            const lfs = Math.min(50, barH * 0.6, (labelR - 120) / Math.max(1, row.label.length * 0.64));
            const pulse = hi ? springAt(t, st + grow * 0.8, {damping: 12, stiffness: 160, fps}) : 0;
            const glowA = hi && !flat ? Math.min(1, g) * (0.55 + Math.max(0, pulse - 1) * 2.5) : 0;
            return (
              <React.Fragment key={i}>
                {/* Label block, right-aligned against the bars */}
                <div style={{
                  position: 'absolute', left: 120, width: labelR - 120, top: cy, transform: `translateY(-50%) translateX(${(1 - labIn) * -16}px)`,
                  display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6, opacity: labIn,
                }}>
                  {row.tag && (
                    <div style={font(theme, 'label', {
                      fontSize: Math.min(26, barH * 0.3), color: hi ? c.text : c.textMuted, padding: '3px 12px', letterSpacing: '0.08em',
                      border: `${Math.max(1.5, theme.hairline * 1.5)}px solid ${hi ? c.text : c.textDim}`, borderRadius: Math.min(theme.radius.small, 6), whiteSpace: 'nowrap',
                    })}>{row.tag}</div>
                  )}
                  <div style={font(theme, 'body', {
                    fontSize: lfs, fontWeight: 800, color: hi ? c.text : c.textMuted, lineHeight: 1.05,
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: labelR - 120,
                  })}>{row.label}</div>
                </div>

                {/* Glow under highlighted bars (soft blurred copy, no computed colours) */}
                {glowA > 0 && (
                  <div style={{
                    position: 'absolute', left: barX, top: cy - barH / 2, width: w * g, height: barH, borderRadius: r,
                    background: c.accent, filter: `blur(${glowy ? 26 : 20}px)`, opacity: Math.min(0.9, glowA),
                  }} />
                )}
                <div style={{
                  position: 'absolute', left: barX, top: cy - barH / 2, width: w * g, height: barH, borderRadius: r,
                  background: fill, opacity: g > 0 ? 1 : 0, overflow: 'hidden',
                }} />
                <div style={font(theme, 'display', {
                  position: 'absolute', top: cy, height: barH, transform: 'translateY(-50%)', display: 'flex', alignItems: 'center',
                  ...(inside ? {right: W - (barX + w * g) + 22} : {left: barX + w * g + 20}),
                  fontSize: vfs, letterSpacing: '0.01em', color: inside ? ink : hi ? c.text : c.textMuted,
                  fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', opacity: ramp(t, st + grow * 0.25, s(0.25)),
                })}>{text}</div>
              </React.Fragment>
            );
          })}
        </AbsoluteFill>
      </AbsoluteFill>
      {wipe && edgeOn && (
        <AbsoluteFill style={{clipPath: edgeClip, WebkitClipPath: edgeClip, background: c.accent2}} />
      )}
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <BenchmarkBars
      theme={theme}
      title="Agent benchmark"
      rows={[
        {tag: 'v4', label: 'Agent Pro', value: 34523, highlight: true},
        {tag: 'v4', label: 'Agent Lite', value: 34324, highlight: true},
        {tag: 'v3', label: 'Agent Pro', value: 25842},
        {tag: 'v2', label: 'Open-source baseline', value: 14845},
      ]}
      behind={<PlaceholderFace />}
    />
  );
}
