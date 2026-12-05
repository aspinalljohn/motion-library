import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOut, easeInOut, easeIn, lerp, clamp01, prng, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';

export const meta = {
  slug: 'chart-annotate',
  name: 'Chart Annotate',
  category: 'Data',
  kind: 'scene',
  purpose: 'A single time series draws on, then gets annotated beat by beat: an arrow and drop line pin a named point, a dashed rule marks an event, and a glowing segment calls out one period, sliding to the next when you compare eras.',
  whenToUse: 'When one trend carries the story and you need to point at moments in it: "it peaked here", "then the agent went live", "look at the two years after". Time each annotation to the sentence that names it.',
  avoid: 'Two competing series (use line-race). More than four annotations. Data the viewer must read precisely; the annotations are the message.',
  durationInFrames: 300,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'title', type: 'string', default: "''", description: 'Chart title, top-left (1 to 3 words).'},
    {name: 'subtitle', type: 'string', default: "''", description: 'Unit line under the title.'},
    {name: 'values', type: 'number[]', default: '[]', description: 'The series, evenly spaced in time.'},
    {name: 'xLabels', type: 'string[]', default: '[]', description: 'Tick labels spread evenly under the x axis.'},
    {name: 'yMin', type: 'number', default: 'auto', description: 'Bottom of the y axis.'},
    {name: 'yMax', type: 'number', default: 'auto', description: 'Top of the y axis.'},
    {name: 'prefix', type: 'string', default: "''", description: 'Before values (ticks and point labels).'},
    {name: 'suffix', type: 'string', default: "''", description: 'After values, e.g. "K", "%".'},
    {name: 'decimals', type: 'number', default: '0', description: 'Decimal places on values.'},
    {name: 'source', type: 'string', default: "''", description: 'Small source line under the chart.'},
    {name: 'annotations', type: '{type, x?, from?, to?, label?, at?, dir?}[]', default: '[]', description: "In order of appearance. type 'point' (arrow + drop line at index x; dir nw | ne | sw | se), 'event' (dashed rule at index x), 'window' (glowing segment from..to; later windows slide the glow along). at = start in seconds (defaults space them after the draw)."},
    {name: 'drawDur', type: 'number', default: '2.6', description: 'Seconds the line takes to draw.'},
  ],
  sources: [
    {creator: 'PolyMatter', videoId: 'j2QEieIiiXg', t: '4:50', seconds: 290, note: 'Tilted white arrow pops onto the peak of a gold series; thin white rules grow up from the axis to frame a window.'},
    {creator: 'PolyMatter', videoId: 'j2QEieIiiXg', t: '7:14', seconds: 434, note: 'Dashed white vertical event marker drawn top to bottom with its label, inline series labels instead of a legend.'},
    {creator: 'PolyMatter', videoId: 'j2QEieIiiXg', t: '6:26', seconds: 386, note: 'The line turns white with an outer glow between two markers, then the glow window slides along to the next era.'},
    {creator: 'Fireship', videoId: 'sPGzM3ktJVE', t: '1:18', seconds: 78, note: 'Chart takeaway: a short label slapped over the plot and a drawn arrow pointing at the recent uptick.'},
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

const DIRS = {nw: [-1, -1], ne: [1, -1], sw: [-1, 1], se: [1, 1]};

export default function ChartAnnotate({
  theme: th = 'studio', title = '', subtitle = '', values = [], xLabels = [], yMin, yMax,
  prefix = '', suffix = '', decimals = 0, source = '', annotations = [], drawDur = 2.6,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const s = useTimeScale(10);
  const glowy = theme.glow(c.accent) !== 'none';
  const lifted = theme.shadow !== 'none';
  const round = theme.radius.pill > 10;
  const fmtOpts = {prefix, suffix, decimals};
  const vals = values.length > 1 ? values : [0, 0];
  const N = vals.length;

  // Scales.
  const dMin = Math.min(...vals), dMax = Math.max(...vals);
  const step = niceStep((yMax ?? dMax) - (yMin ?? dMin), 4);
  const lo = yMin ?? Math.floor(dMin / step) * step;
  const hi = yMax ?? Math.ceil(dMax / step) * step;
  const ticks = [];
  for (let v = lo; v <= hi + step * 0.01; v += step) ticks.push(v);
  const tickDec = step < 1 ? Math.min(2, Math.ceil(-Math.log10(step))) : 0;

  const x0 = 250, x1 = 1380;
  const yT = title ? 300 : 200, yB = 770;
  const X = (i) => x0 + (i / (N - 1)) * (x1 - x0);
  const Y = (v) => yB - ((v - lo) / Math.max(1e-9, hi - lo)) * (yB - yT);
  const valAt = (u) => {
    const i = Math.min(N - 2, Math.max(0, Math.floor(u)));
    return lerp(vals[i], vals[i + 1], clamp01(u - i));
  };
  const pathBetween = (a, b) => {
    const A = Math.max(0, Math.min(N - 1, a)), B = Math.max(A, Math.min(N - 1, b));
    const pts = [[X(A), Y(valAt(A))]];
    for (let i = Math.floor(A) + 1; i < B; i++) pts.push([X(i), Y(vals[i])]);
    pts.push([X(B), Y(valAt(B))]);
    return pts.map(([x, y], k) => `${k ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  };

  // Timeline.
  const bgIn = ramp(t, 0, s(0.35));
  const gridIn = ramp(t, s(0.1), s(0.6), easeInOut);
  const titleIn = ramp(t, s(0.15), s(0.45));
  const drawAt = s(0.5), drawLen = s(drawDur);
  const p = ramp(t, drawAt, drawLen, easeInOut);
  const exit = ramp(t, dur - 0.5, 0.45, easeIn);
  const afterDraw = drawAt + drawLen + s(0.25);
  const anns = annotations.slice(0, 6).map((a, i) => ({...a, start: a.at != null ? s(a.at) : afterDraw + s(i * 1.15)}));

  const softGlow = (col, r1 = 8) => (glowy ? `drop-shadow(0 0 ${r1}px ${col}) drop-shadow(0 0 ${r1 * 2}px ${col})` : lifted ? `drop-shadow(0 0 ${r1}px ${col})` : 'none');
  const lineFx = glowy ? `drop-shadow(0 0 8px ${c.accent})` : lifted ? 'drop-shadow(0 3px 6px rgba(0,0,0,.35))' : 'none';
  const labelFont = (extra) => font(theme, 'label', {textTransform: 'none', letterSpacing: '0.04em', ...extra});
  const strokeW = Math.max(2, theme.hairline * 2);

  // Windows: the glow sits on the latest window, sliding from the previous one.
  const wins = anns.filter((a) => a.type === 'window');
  let win = null;
  for (let k = 0; k < wins.length; k++) {
    const w = wins[k];
    if (t < w.start) break;
    const prev = wins[k - 1];
    const m = prev ? ramp(t, w.start, s(0.75), easeInOut) : 1;
    win = {
      from: prev ? lerp(prev.from, w.from, m) : w.from,
      to: prev ? lerp(prev.to, w.to, m) : w.to,
      grow: prev ? 1 : ramp(t, w.start, s(0.45), easeOut),
      glow: prev ? 1 : ramp(t, w.start + s(0.3), s(0.5), easeOut),
      label: w.label, prevLabel: prev ? prev.label : null, swap: m,
      pulse: ramp(t, w.start + s(prev ? 0.75 : 0.8), s(0.6)),
    };
  }

  return (
    <AbsoluteFill style={{opacity: bgIn * (1 - exit), filter: exit > 0 ? `blur(${exit * 8}px)` : 'none'}}>
      <SceneBackground theme={theme} />

      {title && (
        <div style={{position: 'absolute', left: 160, top: 100, width: 1100, opacity: titleIn, transform: `translateY(${(1 - titleIn) * 14}px)`}}>
          <div style={font(theme, 'display', {fontSize: 64, lineHeight: 1.05, color: c.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'})}>{title}</div>
          {subtitle && <div style={font(theme, 'label', {fontSize: 24, color: c.textMuted, marginTop: 14})}>{subtitle}</div>}
        </div>
      )}

      {/* Grid */}
      {ticks.map((v, k) => (
        <React.Fragment key={k}>
          <div style={{position: 'absolute', left: x0, top: Y(v), width: (x1 - x0) * gridIn, height: Math.max(1, theme.hairline), background: c.line, opacity: v === lo ? 1 : 0.6}} />
          <div style={labelFont({position: 'absolute', right: 1920 - x0 + 26, top: Y(v), transform: 'translateY(-50%)', fontSize: 24, color: c.textDim, opacity: gridIn, whiteSpace: 'nowrap'})}>
            {v === 0 ? '0' : fmtV(v, {prefix, suffix, decimals: tickDec})}
          </div>
        </React.Fragment>
      ))}
      {xLabels.map((lab, k) => {
        const x = x0 + (xLabels.length > 1 ? k / (xLabels.length - 1) : 0) * (x1 - x0);
        return (
          <div key={k} style={labelFont({position: 'absolute', left: x, top: yB + 22, transform: 'translateX(-50%)', fontSize: 24, color: c.textMuted, opacity: gridIn, whiteSpace: 'nowrap'})}>{lab}</div>
        );
      })}
      {source && (
        <div style={labelFont({position: 'absolute', left: x0, top: yB + 76, fontSize: 20, color: c.textDim, opacity: gridIn, whiteSpace: 'nowrap', maxWidth: 1000, overflow: 'hidden', textOverflow: 'ellipsis'})}>{source}</div>
      )}

      {/* Window band + rules (behind the line) */}
      {win && (() => {
        const xa = X(win.from), xb = X(win.to);
        const ya = Y(valAt(win.from)), yb = Y(valAt(win.to));
        return (
          <>
            <div style={{position: 'absolute', left: xa, top: yT, width: xb - xa, height: yB - yT, background: c.text, opacity: 0.06 * win.grow}} />
            <div style={{position: 'absolute', left: xa - strokeW / 2, top: lerp(yB, ya, win.grow), width: strokeW, height: (yB - ya) * win.grow, background: c.text}} />
            <div style={{position: 'absolute', left: xb - strokeW / 2, top: lerp(yB, yb, win.grow), width: strokeW, height: (yB - yb) * win.grow, background: c.text}} />
          </>
        );
      })()}

      {/* Event rules */}
      {anns.filter((a) => a.type === 'event').map((a, k) => {
        const d = ramp(t, a.start, s(0.5), easeInOut);
        if (d <= 0) return null;
        const x = X(Math.max(0, Math.min(N - 1, a.x ?? 0)));
        return (
          <svg key={`ev${k}`} width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
            <line x1={x} y1={yT - 6} x2={x} y2={lerp(yT - 6, yB, d)} stroke={c.text} strokeWidth={strokeW} strokeDasharray="10 10" opacity={0.9} />
          </svg>
        );
      })}

      {/* Line + glowing window segment */}
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        {p > 0 && (
          <path d={pathBetween(0, p * (N - 1))} fill="none" stroke={c.accent} strokeWidth={5}
            strokeLinecap={round ? 'round' : 'butt'} strokeLinejoin="round" style={{filter: lineFx}} />
        )}
        {win && win.glow > 0 && (
          <path d={pathBetween(win.from, lerp(win.from, win.to, win.glow))} fill="none" stroke={c.text}
            strokeWidth={6.5 + 2 * Math.sin(Math.PI * win.pulse)} strokeLinecap={round ? 'round' : 'butt'} strokeLinejoin="round"
            style={{filter: softGlow(c.text, 6 + 6 * Math.sin(Math.PI * win.pulse))}} />
        )}
      </svg>

      {/* Event labels (above the plot) */}
      {anns.filter((a) => a.type === 'event' && a.label).map((a, k) => {
        const li = ramp(t, a.start + s(0.35), s(0.4));
        const x = X(Math.max(0, Math.min(N - 1, a.x ?? 0)));
        return (
          <div key={`evl${k}`} style={labelFont({
            position: 'absolute', left: x > x1 - 260 ? x - 14 : x + 14, top: yT - 4,
            transform: `translate(${x > x1 - 260 ? '-100%' : '0'},-100%) translateY(${(1 - li) * 8}px)`, opacity: li,
            fontSize: 26, color: c.text, textTransform: 'uppercase', letterSpacing: '0.1em', whiteSpace: 'nowrap',
          })}>{a.label}</div>
        );
      })}

      {/* Window label (inside the band, top) */}
      {win && (win.label || win.prevLabel) && (() => {
        const cx = (X(win.from) + X(win.to)) / 2;
        const li = win.prevLabel ? clamp01((win.swap - 0.6) / 0.4) : ramp(t, wins.find((w) => w.label === win.label)?.start + s(0.45), s(0.4));
        return (
          <>
            {win.prevLabel && win.swap < 1 && (
              <div style={labelFont({position: 'absolute', left: cx, top: yB - 22, transform: 'translate(-50%,-100%)', opacity: 1 - clamp01(win.swap / 0.4), fontSize: 30, fontWeight: 800, color: c.text, whiteSpace: 'nowrap'})}>{win.prevLabel}</div>
            )}
            {win.label && (
              <div style={labelFont({position: 'absolute', left: cx, top: yB - 22, transform: `translate(-50%,-100%) translateY(${(1 - li) * 8}px)`, opacity: li, fontSize: 30, fontWeight: 800, color: c.text, whiteSpace: 'nowrap', textShadow: glowy ? theme.glow(c.text) : 'none'})}>{win.label}</div>
            )}
          </>
        );
      })()}

      {/* Points: arrow + drop line + label */}
      {anns.filter((a) => a.type === 'point').map((a, k) => {
        if (t < a.start) return null;
        const xi = Math.max(0, Math.min(N - 1, a.x ?? 0));
        const px = X(xi), py = Y(valAt(xi));
        const [dx, dy] = DIRS[a.dir] || DIRS.nw;
        const pop = springAt(t, a.start, {damping: 10, stiffness: 210, fps});
        const drop = ramp(t, a.start + s(0.2), s(0.45), easeInOut);
        const li = ramp(t, a.start + s(0.25), s(0.4));
        const dot = springAt(t, a.start + s(0.05), {damping: 13, stiffness: 240, fps});
        // Arrow: tip 22px from the point, 120px long, pointing back at it.
        const L = 120, gap = 22;
        const ux = dx / Math.SQRT2, uy = dy / Math.SQRT2;
        const tipX = px + ux * gap, tipY = py + uy * gap;
        const tailX = tipX + ux * L, tailY = tipY + uy * L;
        const ang = Math.atan2(-uy, -ux) * 180 / Math.PI; // direction tail -> tip
        const labX = tailX + ux * 14, labY = tailY + uy * 14;
        return (
          <React.Fragment key={`pt${k}`}>
            <div style={{position: 'absolute', left: px - strokeW / 2, top: py, width: strokeW, height: (yB - py) * drop, background: c.text, opacity: 0.75}} />
            <div style={{
              position: 'absolute', left: px, top: py, width: 22, height: 22, transform: `translate(-50%,-50%) scale(${Math.max(0, dot)})`,
              borderRadius: round ? '50%' : 2, background: c.text, boxShadow: `0 0 0 6px ${c.bg}`,
            }} />
            {/* Arrow drawn pointing right, rotated to aim at the point; scales from its tip. */}
            <div style={{
              position: 'absolute', left: tipX - L, top: tipY - 30, width: L, height: 60,
              transformOrigin: '100% 50%', transform: `rotate(${ang}deg) scale(${Math.max(0, pop)})`,
              filter: lifted ? 'drop-shadow(0 4px 10px rgba(0,0,0,.4))' : 'none',
            }}>
              <svg width={L} height={60} style={{overflow: 'visible'}}>
                <polygon points={`0,22 ${L - 44},22 ${L - 44},6 ${L},30 ${L - 44},54 ${L - 44},38 0,38`} fill={c.text} strokeLinejoin="round" />
              </svg>
            </div>
            <div style={{
              position: 'absolute', left: labX, top: labY, opacity: li,
              transform: `translate(${dx < 0 ? '-100%' : '0'}, ${dy < 0 ? '-100%' : '0'}) translateY(${(1 - li) * 8}px)`,
              display: 'flex', flexDirection: 'column', alignItems: dx < 0 ? 'flex-end' : 'flex-start', gap: 4, whiteSpace: 'nowrap',
            }}>
              {a.label && <div style={font(theme, 'display', {fontSize: 44, lineHeight: 1, color: c.text})}>{a.label}</div>}
              <div style={labelFont({fontSize: 26, color: c.accent, textShadow: glowy ? `0 0 12px ${c.accent}` : 'none'})}>{fmtV(valAt(xi), fmtOpts)}</div>
            </div>
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
}

// Sample data: weekly support tickets (thousands), monthly 2019 to 2026.
const r = prng(23);
let drift = 0;
const TICKETS = Array.from({length: 96}, (_, i) => {
  drift = drift * 0.6 + (r() - 0.5) * 0.36;
  const base = i < 62 ? 2.1 + 4.5 * Math.pow(i / 62, 1.35) : 6.6 - 3.1 * (1 - Math.exp(-(i - 62) / 11));
  return Math.round((base + drift) * 100) / 100;
});
const PEAK = TICKETS.slice(0, 66).reduce((m, v, i, a) => (v > a[m] ? i : m), 0);

export function Example({theme}) {
  return (
    <ChartAnnotate
      theme={theme}
      title="Support tickets"
      subtitle="Thousands per week"
      values={TICKETS}
      xLabels={['2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026']}
      yMin={0}
      yMax={8}
      suffix="K"
      decimals={1}
      source="Source: internal helpdesk export"
      annotations={[
        {type: 'point', x: PEAK, label: 'Peak', dir: 'nw'},
        {type: 'event', x: 64, label: 'Agent live'},
        {type: 'window', from: 40, to: PEAK, label: 'Before'},
        {type: 'window', from: 66, to: 95, label: 'After'},
      ]}
    />
  );
}
