import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOut, easeInOut, easeIn, lerp, clamp01, prng, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';

export const meta = {
  slug: 'line-race',
  name: 'Line Race',
  category: 'Data',
  kind: 'scene',
  purpose: 'Two lines draw head to head across a clean grid. A pointer tag rides each leading point with its live value, and the moment one line overtakes the other is marked with a pulse and a dashed rule.',
  whenToUse: 'When you compare two trends over time and the story is the overtake: "automated work passed manual work in 2025", "the new tool caught up in six months". Land the crossover on the words "and then".',
  avoid: 'More than three lines, or data with no crossing or gap worth showing. Exact readings (it is a story chart). A single trend with events (use chart-annotate).',
  durationInFrames: 210,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'title', type: 'string', default: "''", description: 'Chart title, top-left (1 to 3 words).'},
    {name: 'subtitle', type: 'string', default: "''", description: 'Unit line under the title.'},
    {name: 'series', type: '{name, points: number[], tone?, logo?}[]', default: '[]', description: 'Two (max three) series, same length. tone: accent | text | accent2 | muted (defaults accent, text, accent2). logo is an optional src or node shown in the tag.'},
    {name: 'xLabels', type: 'string[]', default: '[]', description: 'Tick labels spread evenly under the x axis (e.g. years).'},
    {name: 'yMin', type: 'number', default: 'auto', description: 'Bottom of the y axis.'},
    {name: 'yMax', type: 'number', default: 'auto', description: 'Top of the y axis.'},
    {name: 'prefix', type: 'string', default: "''", description: 'Before values in tags and ticks.'},
    {name: 'suffix', type: 'string', default: "''", description: 'After values in tags and ticks, e.g. "%".'},
    {name: 'decimals', type: 'number', default: '0', description: 'Decimal places in tags.'},
    {name: 'crossLabel', type: 'string', default: "''", description: 'Label on the dashed rule at the first crossing (1 to 3 words). The crossing pulse shows even without it.'},
    {name: 'drawDur', type: 'number', default: '3.2', description: 'Seconds the lines take to draw.'},
  ],
  sources: [
    {creator: 'PolyMatter', videoId: 't9PF8V132Y4', t: '3:06', seconds: 186, note: 'Two thick lines (white and orange) draw left to right in sync over faint gridlines, brand marks riding the tips, crossing near the right edge.'},
    {creator: 'Marques Brownlee', videoId: 'hdMszZ2ah5Q', t: '6:46', seconds: 406, note: 'Two-line fan-speed chart on black grid; solid colour tags with a small triangular pointer pinned to each line with the final value.'},
  ],
};

const fmt = (v, d) => v.toLocaleString('en-US', {minimumFractionDigits: d, maximumFractionDigits: d});
const fmtV = (v, {prefix, suffix, decimals}) => `${v < 0 ? '−' : ''}${prefix}${fmt(Math.abs(v), decimals)}${suffix}`;

function niceStep(range, count) {
  const raw = range / Math.max(1, count);
  const p = Math.pow(10, Math.floor(Math.log10(raw || 1)));
  const m = raw / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
}

const TONES = ['accent', 'text', 'accent2'];

export default function LineRace({
  theme: th = 'studio', title = '', subtitle = '', series = [], xLabels = [], yMin, yMax,
  prefix = '', suffix = '', decimals = 0, crossLabel = '', drawDur = 3.2,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const s = useTimeScale(7);
  const glowy = theme.glow(c.accent) !== 'none';
  const lifted = theme.shadow !== 'none';
  const round = theme.radius.pill > 10;
  const list = series.slice(0, 3).filter((sr) => sr && sr.points && sr.points.length > 1);
  const N = Math.max(2, ...list.map((sr) => sr.points.length));
  const fmtOpts = {prefix, suffix, decimals};

  const toneOf = (sr, i) => sr.tone || TONES[i] || 'muted';
  const colorOf = (tone) => ({accent: c.accent, text: c.text, accent2: c.accent2, muted: c.textMuted}[tone] || c.text);
  const inkOf = (tone) => (tone === 'accent' ? c.onAccent : c.bg);

  // Scales.
  const all = list.flatMap((sr) => sr.points);
  const dMin = all.length ? Math.min(...all) : 0, dMax = all.length ? Math.max(...all) : 1;
  const step = niceStep((yMax ?? dMax) - (yMin ?? dMin), 4);
  const lo = yMin ?? Math.floor(dMin / step) * step;
  const hi = yMax ?? Math.ceil(dMax / step) * step;
  const ticks = [];
  for (let v = lo; v <= hi + step * 0.01; v += step) ticks.push(v);

  // Geometry: plot on the left two thirds; tags ride out to the right.
  const x0 = 250, x1 = 1290;
  const yT = title ? 290 : 190, yB = 770;
  const X = (i) => x0 + (i / (N - 1)) * (x1 - x0);
  const Y = (v) => yB - ((v - lo) / Math.max(1e-9, hi - lo)) * (yB - yT);
  const valAt = (pts, u) => {
    const i = Math.min(pts.length - 2, Math.max(0, Math.floor(u)));
    return lerp(pts[i], pts[i + 1], clamp01(u - i));
  };

  // Timeline.
  const bgIn = ramp(t, 0, s(0.35));
  const gridIn = ramp(t, s(0.1), s(0.6), easeInOut);
  const titleIn = ramp(t, s(0.15), s(0.45));
  const drawAt = s(0.6), drawLen = s(drawDur);
  const p = ramp(t, drawAt, drawLen, easeInOut);
  const u = p * (N - 1);
  const exit = ramp(t, dur - 0.5, 0.45, easeIn);

  // First crossing between series 0 and 1.
  let cross = null;
  if (list.length >= 2) {
    const a = list[0].points, b = list[1].points;
    for (let i = 0; i < Math.min(a.length, b.length) - 1; i++) {
      const d0 = a[i] - b[i], d1 = a[i + 1] - b[i + 1];
      if (d0 === 0 || d0 * d1 < 0) {
        const f = d0 === 0 ? 0 : d0 / (d0 - d1);
        cross = {u: i + f, v: lerp(a[i], a[i + 1], f)};
        break;
      }
    }
  }
  // Time the draw reaches the crossing (invert the eased progress).
  let crossT = null;
  if (cross) {
    const target = cross.u / (N - 1);
    let lo2 = 0, hi2 = 1;
    for (let k = 0; k < 24; k++) {
      const mid = (lo2 + hi2) / 2;
      if (easeInOut(mid) < target) lo2 = mid; else hi2 = mid;
    }
    crossT = drawAt + lo2 * drawLen;
  }

  // Tips and tags (pushed apart so they never overlap).
  const pillH = 64;
  const tips = list.map((sr, i) => {
    const v = valAt(sr.points, Math.min(u, sr.points.length - 1));
    return {i, x: X(Math.min(u, sr.points.length - 1)), y: Y(v), v, tone: toneOf(sr, i)};
  });
  const tagY = tips.map((tp) => tp.y);
  for (let pass = 0; pass < 3; pass++) {
    const order = tagY.map((y, i) => [y, i]).sort((m, n) => m[0] - n[0]);
    for (let k = 1; k < order.length; k++) {
      const [ya, ia] = order[k - 1], [yb, ib] = order[k];
      const need = pillH + 12 - (yb - ya);
      if (need > 0) { tagY[ia] -= need / 2; tagY[ib] += need / 2; order[k][0] = tagY[ib]; }
    }
  }
  for (let k = 0; k < tagY.length; k++) tagY[k] = Math.min(778, Math.max(yT - 30, tagY[k]));

  const pathFor = (pts) => {
    const n = Math.min(u, pts.length - 1);
    const out = [];
    for (let i = 0; i <= Math.floor(n); i++) out.push([X(i), Y(pts[i])]);
    if (n % 1 > 0) out.push([X(n), Y(valAt(pts, n))]);
    return out.map(([x, y], k) => `${k ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  };

  const lineFx = (col) => (glowy ? `drop-shadow(0 0 9px ${col})` : lifted ? 'drop-shadow(0 3px 6px rgba(0,0,0,.35))' : 'none');
  const tagIn = ramp(t, drawAt + s(0.1), s(0.35));
  const landPop = springAt(t, drawAt + drawLen - s(0.05), {damping: 11, stiffness: 190, fps});
  const landScale = 1 + (landPop > 1 ? (landPop - 1) * 0.5 : 0);

  // Crossing marker.
  const crossOn = crossT != null && t >= crossT;
  const pulse = crossOn ? ramp(t, crossT, s(0.9), easeOut) : 0;
  const ringIn = crossOn ? springAt(t, crossT, {damping: 12, stiffness: 200, fps}) : 0;
  const ruleIn = crossOn ? ramp(t, crossT + s(0.1), s(0.5), easeInOut) : 0;
  const crossLabIn = crossOn ? ramp(t, crossT + s(0.35), s(0.4)) : 0;
  const cx = cross ? X(cross.u) : 0, cy = cross ? Y(cross.v) : 0;

  const labelFont = (extra) => font(theme, 'label', {textTransform: 'none', letterSpacing: '0.04em', ...extra});

  return (
    <AbsoluteFill style={{opacity: bgIn * (1 - exit), filter: exit > 0 ? `blur(${exit * 8}px)` : 'none'}}>
      <SceneBackground theme={theme} />

      {title && (
        <div style={{position: 'absolute', left: 160, top: 100, width: 1200, opacity: titleIn, transform: `translateY(${(1 - titleIn) * 14}px)`}}>
          <div style={font(theme, 'display', {fontSize: 64, lineHeight: 1.05, color: c.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'})}>{title}</div>
          {subtitle && <div style={font(theme, 'label', {fontSize: 24, color: c.textMuted, marginTop: 14})}>{subtitle}</div>}
        </div>
      )}

      {/* Grid + y ticks */}
      {ticks.map((v, k) => (
        <React.Fragment key={k}>
          <div style={{position: 'absolute', left: x0, top: Y(v), width: (x1 - x0) * gridIn, height: Math.max(1, theme.hairline), background: c.line, opacity: v === lo ? 1 : 0.65}} />
          <div style={labelFont({position: 'absolute', right: 1920 - x0 + 26, top: Y(v), transform: 'translateY(-50%)', fontSize: 24, color: c.textDim, opacity: gridIn, whiteSpace: 'nowrap'})}>
            {v === 0 ? '0' : fmtV(v, {prefix, suffix, decimals: step < 1 ? 1 : 0})}
          </div>
        </React.Fragment>
      ))}
      {/* x labels */}
      {xLabels.map((lab, k) => {
        const x = x0 + (xLabels.length > 1 ? k / (xLabels.length - 1) : 0) * (x1 - x0);
        const reached = clamp01((p * (x1 - x0) - (x - x0)) / 60 + 1);
        return (
          <div key={k} style={labelFont({position: 'absolute', left: x, top: yB + 22, transform: 'translateX(-50%)', fontSize: 24, color: c.textMuted, opacity: gridIn * (0.35 + 0.65 * reached), whiteSpace: 'nowrap'})}>{lab}</div>
        );
      })}

      {/* Crossing rule (behind the lines) */}
      {cross && ruleIn > 0 && (
        <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
          <line x1={cx} y1={yT} x2={cx} y2={lerp(yT, yB, ruleIn)} stroke={c.textMuted} strokeWidth={Math.max(2, theme.hairline * 2)} strokeDasharray="8 10" />
        </svg>
      )}
      {cross && crossLabel && (
        <div style={labelFont({
          position: 'absolute', left: cx, top: yT - 18, transform: `translate(-50%,-100%) translateY(${(1 - crossLabIn) * 8}px)`,
          fontSize: 26, color: c.text, opacity: crossLabIn, whiteSpace: 'nowrap', textTransform: 'uppercase', letterSpacing: '0.1em',
        })}>{crossLabel}</div>
      )}

      {/* Lines */}
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        {p > 0 && list.map((sr, i) => {
          const col = colorOf(toneOf(sr, i));
          return (
            <path key={i} d={pathFor(sr.points)} fill="none" stroke={col} strokeWidth={i === 0 ? 7 : 6}
              strokeLinecap={round ? 'round' : 'butt'} strokeLinejoin="round" style={{filter: lineFx(col)}} />
          );
        }).reverse()}
        {cross && crossOn && (
          <>
            <circle cx={cx} cy={cy} r={18 + pulse * 46} fill="none" stroke={c.text} strokeWidth={3} opacity={(1 - pulse) * 0.8} />
            <circle cx={cx} cy={cy} r={15 * Math.max(0, ringIn)} fill={c.bg} stroke={c.text} strokeWidth={4} />
          </>
        )}
      </svg>

      {/* Tip dots */}
      {p > 0 && tips.map((tp) => (
        <div key={tp.i} style={{
          position: 'absolute', left: tp.x, top: tp.y, width: 22, height: 22, transform: 'translate(-50%,-50%)',
          borderRadius: round ? '50%' : 2, background: colorOf(tp.tone), boxShadow: `0 0 0 5px ${c.bg}`,
        }} />
      ))}

      {/* Pointer tags riding the tips */}
      {p > 0 && tips.map((tp) => {
        const sr = list[tp.i];
        const col = colorOf(tp.tone), ink = inkOf(tp.tone);
        const ty = tagY[tp.i];
        const left = tp.x + 30;
        const dy = ty - tp.y;
        return (
          <div key={`tag${tp.i}`} style={{
            position: 'absolute', left, top: ty, height: pillH, transform: `translateY(-50%) scale(${tagIn * landScale})`, transformOrigin: 'left center',
            opacity: tagIn, display: 'flex', alignItems: 'center',
          }}>
            {/* pointer: a small triangle aimed back at the tip */}
            <svg width={18} height={pillH} style={{overflow: 'visible', marginRight: -1}}>
              <polygon points={`18,${pillH / 2 - 11} 18,${pillH / 2 + 11} 0,${pillH / 2 - Math.max(-20, Math.min(20, dy))}`} fill={col} />
            </svg>
            <div style={{
              height: pillH, display: 'flex', alignItems: 'center', gap: 14, padding: sr.logo ? '0 20px 0 10px' : '0 20px',
              background: col, borderRadius: Math.min(theme.radius.small, 10), whiteSpace: 'nowrap',
            }}>
              {sr.logo && (
                <div style={{width: 40, height: 40, borderRadius: Math.min(theme.radius.small, 8), overflow: 'hidden', position: 'relative', flexShrink: 0}}>
                  <Media src={sr.logo} fit="contain" />
                </div>
              )}
              <span style={labelFont({fontSize: 26, color: ink, textTransform: 'uppercase', letterSpacing: '0.1em', maxWidth: 230, overflow: 'hidden', textOverflow: 'ellipsis'})}>{sr.name}</span>
              <span style={font(theme, 'display', {fontSize: 36, color: ink, fontVariantNumeric: 'tabular-nums', letterSpacing: '0'})}>{fmtV(tp.v, fmtOpts)}</span>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
}

// Sample data: share of weekly work done by agents vs by hand, quarterly.
const r = prng(7);
const MANUAL = Array.from({length: 29}, (_, i) => {
  const u = i / 28;
  return Math.round(Math.max(18, 90 - 62 * Math.pow(u, 1.6) + (r() - 0.5) * 4));
});
const AGENTS = MANUAL.map((m, i) => Math.round(Math.min(90, 100 - m - 6 + (r() - 0.5) * 4 + (i > 20 ? 4 : 0))));

export function Example({theme}) {
  return (
    <LineRace
      theme={theme}
      title="Who does the work"
      subtitle="Share of weekly tasks"
      series={[
        {name: 'Agents', points: AGENTS, tone: 'accent'},
        {name: 'Manual', points: MANUAL, tone: 'text'},
      ]}
      xLabels={['2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026']}
      yMin={0}
      yMax={100}
      suffix="%"
      crossLabel="Tipping point"
    />
  );
}
