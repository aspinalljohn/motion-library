import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, ramp, easeOut, easeInOut, easeIn, lerp, clamp01, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';

export const meta = {
  slug: 'diverging-bars',
  name: 'Diverging Bars',
  category: 'Data',
  kind: 'scene',
  purpose: 'Bars ripple out from a zero line, up for gains and down for losses, each with its value. The colour switches where the story turns: at the sign flip, or at a break point you choose.',
  whenToUse: 'When a series goes from losing to winning (or the other way): "it lost money for five months, then flipped", "applications doubled after 2023". Land the colour change on the turn in your sentence.',
  avoid: 'More than 12 bars. Series with no sign change or break (a plain bar chart says it better). Two series at once.',
  durationInFrames: 180,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'title', type: 'string', default: "''", description: 'Chart title, top-left (1 to 3 words).'},
    {name: 'subtitle', type: 'string', default: "''", description: 'Unit line under the title.'},
    {name: 'bars', type: '{label, value}[]', default: '[]', description: 'Up to 12 bars, left to right. Negative values hang below the zero line.'},
    {name: 'breakAt', type: 'number | null', default: 'null', description: 'Index where the highlight starts. When set, bars before it are neutral and bars from it shade into the accent as they grow; when null, colour follows the sign.'},
    {name: 'yMin', type: 'number', default: 'auto', description: 'Bottom of the axis.'},
    {name: 'yMax', type: 'number', default: 'auto', description: 'Top of the axis.'},
    {name: 'prefix', type: 'string', default: "''", description: 'Before values, e.g. "$".'},
    {name: 'suffix', type: 'string', default: "''", description: 'After values, e.g. "%", "K".'},
    {name: 'decimals', type: 'number', default: '0', description: 'Decimal places on values.'},
    {name: 'showValues', type: 'boolean', default: 'true', description: 'Value label at each bar end.'},
  ],
  sources: [
    {creator: 'How Money Works', videoId: 'FhVbxweMaWM', t: '14:14', seconds: 853, note: 'Framed chart whips in blurred, then red bars grow down from a zero line left to right with value labels; the last positive bar flips to blue.'},
    {creator: 'PolyMatter', videoId: 'j2QEieIiiXg', t: '1:02', seconds: 62, note: 'Bars rise in a left-to-right ripple, translucent while growing; recent years shade from red-orange to gold as they pass the break.'},
  ],
};

const fmt = (v, d) => v.toLocaleString('en-US', {minimumFractionDigits: d, maximumFractionDigits: d});
const fmtV = (v, {prefix, suffix, decimals}) => `${v < 0 ? '−' : v > 0 && prefix === '' && suffix === '%' ? '+' : ''}${prefix}${fmt(Math.abs(v), decimals)}${suffix}`;

function niceStep(range, count) {
  const raw = range / Math.max(1, count);
  const p = Math.pow(10, Math.floor(Math.log10(raw || 1)));
  const m = raw / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
}

export default function DivergingBars({
  theme: th = 'studio', title = '', subtitle = '', bars = [], breakAt = null, yMin, yMax,
  prefix = '', suffix = '', decimals = 0, showValues = true,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const s = useTimeScale(6);
  const glowy = theme.glow(c.accent) !== 'none';
  const lifted = theme.shadow !== 'none';
  const list = bars.slice(0, 12);
  const n = Math.max(1, list.length);
  const fmtOpts = {prefix, suffix, decimals};

  // Scale always includes zero.
  const vs = list.map((b) => b.value);
  const dMin = Math.min(0, ...vs), dMax = Math.max(0, ...vs);
  const step = niceStep(((yMax ?? dMax) - (yMin ?? dMin)) || 1, 5);
  const lo = yMin ?? Math.floor(dMin / step) * step;
  const hi = yMax ?? Math.ceil(dMax / step) * step;
  const ticks = [];
  for (let v = lo; v <= hi + step * 0.01; v += step) ticks.push(Math.round(v / step) * step);

  const x0 = 250, x1 = 1380;
  const yT = title ? 300 : 210, yB = 760;
  const Y = (v) => yB - ((v - lo) / Math.max(1e-9, hi - lo)) * (yB - yT);
  const y0 = Y(0);
  const slot = (x1 - x0) / n;
  const barW = Math.min(150, slot * 0.62);
  const r = Math.min(theme.radius.small, barW * 0.12, 8);

  // Timeline.
  const bgIn = ramp(t, 0, s(0.3));
  const whip = ramp(t, s(0.05), s(0.5), easeOut);
  const titleIn = ramp(t, s(0.2), s(0.45));
  const zeroIn = ramp(t, s(0.35), s(0.5), easeInOut);
  const barsAt = s(0.75);
  const gap = Math.min(s(0.24), s(2.6) / n);
  const grow = s(0.5);
  const exit = ramp(t, dur - 0.5, 0.45, easeIn);

  const labelFont = (extra) => font(theme, 'label', {textTransform: 'none', letterSpacing: '0.04em', ...extra});
  const lfs = Math.min(26, (slot - 8) / 4.2);

  return (
    <AbsoluteFill style={{opacity: bgIn * (1 - exit), filter: exit > 0 ? `blur(${exit * 8}px)` : 'none'}}>
      <SceneBackground theme={theme} />

      {title && (
        <div style={{position: 'absolute', left: 160, top: 100, width: 1100, opacity: titleIn, transform: `translateY(${(1 - titleIn) * 14}px)`}}>
          <div style={font(theme, 'display', {fontSize: 64, lineHeight: 1.05, color: c.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'})}>{title}</div>
          {subtitle && <div style={font(theme, 'label', {fontSize: 24, color: c.textMuted, marginTop: 14})}>{subtitle}</div>}
        </div>
      )}

      {/* Chart body whips in from the right, blurred, then settles */}
      <AbsoluteFill style={{transform: `translateX(${(1 - whip) * 420}px)`, opacity: Math.min(1, whip * 2), filter: whip < 1 ? `blur(${(1 - whip) * 18}px)` : 'none'}}>
        {ticks.map((v, k) => (
          <React.Fragment key={k}>
            {v !== 0 && <div style={{position: 'absolute', left: x0, top: Y(v), width: x1 - x0, height: Math.max(1, theme.hairline), background: c.line, opacity: 0.6}} />}
            <div style={labelFont({position: 'absolute', right: 1920 - x0 + 26, top: Y(v), transform: 'translateY(-50%)', fontSize: 24, color: v === 0 ? c.textMuted : c.textDim, whiteSpace: 'nowrap'})}>
              {v === 0 ? '0' : fmtV(v, {prefix, suffix, decimals: step < 1 ? 1 : 0})}
            </div>
          </React.Fragment>
        ))}

        {list.map((b, i) => {
          const cx = x0 + slot * (i + 0.5);
          const st = barsAt + i * gap;
          const g = ramp(t, st, grow, easeOut);
          const v = b.value * g;
          const top = Math.min(Y(v), y0), h = Math.abs(Y(v) - y0);
          const neg = b.value < 0;
          const hiBar = breakAt != null ? i >= breakAt : !neg;
          const base = breakAt != null ? c.text : neg ? c.negative : c.positive;
          // Highlighted bars shade from the neutral into the accent as they grow.
          const shade = breakAt != null && hiBar ? clamp01((g - 0.25) / 0.6) : 0;
          const valIn = ramp(t, st + grow * 0.7, s(0.3));
          const glow = hiBar && breakAt != null && glowy ? shade : 0;
          const corner = neg ? `0 0 ${r}px ${r}px` : `${r}px ${r}px 0 0`;
          return (
            <React.Fragment key={i}>
              {glow > 0 && (
                <div style={{position: 'absolute', left: cx - barW / 2, top, width: barW, height: h, background: c.accent, filter: 'blur(18px)', opacity: 0.55 * glow}} />
              )}
              <div style={{
                position: 'absolute', left: cx - barW / 2, top, width: barW, height: h, borderRadius: corner, overflow: 'hidden',
                opacity: g > 0 ? 0.35 + 0.65 * g : 0, boxShadow: lifted && g > 0.5 && !glowy ? '0 10px 24px rgba(0,0,0,.25)' : 'none',
              }}>
                <div style={{position: 'absolute', inset: 0, background: base}} />
                {shade > 0 && <div style={{position: 'absolute', inset: 0, background: c.accent, opacity: shade}} />}
              </div>
              {showValues && (
                <div style={font(theme, 'display', {
                  position: 'absolute', left: cx, top: neg ? Y(b.value) + 14 : Y(b.value) - 14,
                  transform: `translate(-50%, ${neg ? '0' : '-100%'}) translateY(${(1 - valIn) * (neg ? -8 : 8)}px)`,
                  fontSize: Math.min(34, slot / 3.6), color: hiBar && breakAt != null ? c.accent : c.text, opacity: valIn, whiteSpace: 'nowrap',
                  fontVariantNumeric: 'tabular-nums', textShadow: hiBar && breakAt != null && glowy ? `0 0 14px ${c.accent}` : 'none',
                })}>{fmtV(b.value, fmtOpts)}</div>
              )}
              <div style={labelFont({
                position: 'absolute', left: cx, top: yB + 22, transform: 'translateX(-50%)', fontSize: lfs, color: c.textMuted,
                opacity: ramp(t, st - s(0.1), s(0.35)), whiteSpace: 'nowrap', maxWidth: slot - 6, overflow: 'hidden', textOverflow: 'ellipsis', textAlign: 'center',
              })}>{b.label}</div>
            </React.Fragment>
          );
        })}

        {/* Zero line on top of the bar roots */}
        <div style={{position: 'absolute', left: x0 - 10, top: y0 - Math.max(2, theme.hairline * 2) / 2, width: (x1 - x0 + 20) * zeroIn, height: Math.max(2, theme.hairline * 2), background: c.text, opacity: 0.85}} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <DivergingBars
      theme={theme}
      title="Monthly profit"
      subtitle="Automation side project"
      bars={[
        {label: 'Jan', value: -12}, {label: 'Feb', value: -9}, {label: 'Mar', value: -10}, {label: 'Apr', value: -6},
        {label: 'May', value: -3}, {label: 'Jun', value: 2}, {label: 'Jul', value: 5}, {label: 'Aug', value: 9},
      ]}
      prefix="$"
      suffix="K"
    />
  );
}
