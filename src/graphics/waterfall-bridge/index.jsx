import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {
  useT, useDur, useFps, ramp, springAt, easeOut, easeOutExpo, easeIn, lerp, clamp01, useTimeScale,
} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';

export const meta = {
  slug: 'waterfall-bridge',
  name: 'Waterfall Bridge',
  category: 'Data',
  kind: 'scene',
  purpose: 'Sequential P&L or margin bridge that starts with a full bar, drops or lifts floating delta bars connected by dashed hairlines, and lands on a highlighted final total with percentage pills.',
  whenToUse: 'When breaking down how revenue becomes profit, how a budget gets spent, or how a starting metric bridges to an ending number step by step.',
  avoid: 'More than 7 steps (bars get narrow and labels crowd), or unrelated metrics that do not sum from start to finish.',
  durationInFrames: 180,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'eyebrow', type: 'string', default: "'UNIT ECONOMICS'", description: 'Small uppercase label above the title.'},
    {name: 'title', type: 'string', default: "'Monthly P&L Bridge'", description: 'Main heading top-left.'},
    {name: 'prefix', type: 'string', default: "'$'", description: 'Currency or unit prefix for bar values.'},
    {name: 'suffix', type: 'string', default: "'K'", description: 'Unit suffix for bar values (e.g. K, M, %).'},
    {name: 'steps', type: 'Array<{label, value, type?}>', default: '5 P&L steps', description: 'Ordered waterfall bars; type is start, delta, or total.'},
  ],
  sources: [
    {
      creator: 'Motion Library',
      videoId: 'round3-data-viz',
      t: '0:00',
      seconds: 0,
      note: 'Sequential margin waterfall bridge with dashed step connectors, count-up values, and highlighted net total bar.',
    },
  ],
};

const DEFAULT_STEPS = [
  {label: 'Revenue', value: 100, type: 'start'},
  {label: 'COGS', value: -28, type: 'delta'},
  {label: 'FBA Fees', value: -24, type: 'delta'},
  {label: 'Ad Spend', value: -19, type: 'delta'},
  {label: 'Net Profit', value: 29, type: 'total'},
];

const fmtVal = (n, prefix, suffix, signed = false) => {
  const abs = Math.round(Math.abs(n));
  const sign = signed ? (n < 0 ? '-' : '+') : (n < 0 ? '-' : '');
  return `${sign}${prefix}${abs.toLocaleString('en-US')}${suffix}`;
};

export default function WaterfallBridge({
  theme: th = 'studio',
  eyebrow = 'UNIT ECONOMICS',
  title = 'Monthly P&L Bridge',
  prefix = '$',
  suffix = 'K',
  steps = DEFAULT_STEPS,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const ts = useTimeScale(6);
  const {width: W, height: H} = useVideoConfig();
  const u = Math.min(W / 1920, H / 1080);

  const flat = theme.shadow === 'none';
  const glowy = theme.glow(c.accent) !== 'none';
  const list = (steps && steps.length ? steps : DEFAULT_STEPS).slice(0, 7);

  // Compute cumulative bridge geometry.
  let running = 0;
  const computed = list.map((s, idx) => {
    const kind = s.type || (idx === 0 ? 'start' : idx === list.length - 1 ? 'total' : 'delta');
    if (kind === 'start') {
      running = s.value;
      return {...s, kind, from: 0, to: s.value, endLevel: running};
    }
    if (kind === 'total') {
      const val = s.value !== undefined ? s.value : running;
      return {...s, kind, value: val, from: 0, to: val, endLevel: val};
    }
    const from = running;
    const to = running + s.value;
    running = to;
    return {...s, kind, from, to, endLevel: running};
  });

  const baseVal = Math.max(1, Math.abs(computed[0]?.value || 100));
  const maxVal = Math.max(10, ...computed.map((s) => Math.max(s.from, s.to, 0)));
  const minVal = Math.min(0, ...computed.map((s) => Math.min(s.from, s.to, 0)));
  const yMax = Math.ceil((maxVal * 1.16) / 10) * 10;
  const yMin = minVal < 0 ? Math.floor((minVal * 1.15) / 10) * 10 : 0;
  const yRange = Math.max(1, yMax - yMin);

  // Layout (1920x1080 design space).
  const cardX = 110;
  const cardY = 230;
  const cardW = 1700;
  const cardH = 740;

  const plotX = 130;
  const plotY = 86;
  const plotW = cardW - 200;
  const plotH = 510;

  const yOf = (val) => plotY + plotH - ((val - yMin) / yRange) * plotH;
  const zeroY = yOf(0);

  const count = computed.length;
  const slotW = plotW / count;
  const barW = Math.min(184, slotW * 0.56);
  const cxOf = (i) => plotX + slotW * (i + 0.5);

  // Timeline.
  const headIn = ramp(t, 0, ts(0.45), easeOutExpo);
  const cardIn = ramp(t, ts(0.08), ts(0.45), easeOut);
  const axisIn = ramp(t, ts(0.18), ts(0.5), easeOut);
  const stepGap = ts(0.62);
  const stepStart = ts(0.38);
  const lastStepAt = stepStart + (count - 1) * stepGap;
  const summaryIn = springAt(t, lastStepAt + ts(0.28), {damping: 16, stiffness: 150, fps});
  const exit = ramp(t, dur - 0.45, 0.45, easeIn);

  const finalItem = computed[count - 1];
  const finalPct = Math.round((finalItem.value / baseVal) * 100);

  const gridTicks = 4;
  const tickValues = Array.from({length: gridTicks + 1}, (_, i) => yMin + (yRange * i) / gridTicks);

  return (
    <AbsoluteFill style={{backgroundColor: c.bg, overflow: 'hidden'}}>
      <SceneBackground theme={theme} />
      <AbsoluteFill style={{opacity: 1 - exit, transform: `translateY(${exit * 16 * u}px)`}}>
        <div
          style={{
            position: 'absolute',
            left: (W - 1920 * u) / 2,
            top: (H - 1080 * u) / 2,
            width: 1920,
            height: 1080,
            transform: `scale(${u})`,
            transformOrigin: '0 0',
          }}
        >
          {/* Header */}
          <div
            style={{
              position: 'absolute',
              left: cardX,
              top: 76,
              width: cardW,
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              opacity: headIn,
              transform: `translateY(${(1 - headIn) * 18}px)`,
            }}
          >
            <div>
              {eyebrow && (
                <div style={font(theme, 'label', {fontSize: 22, color: c.accent, marginBottom: 10})}>
                  {eyebrow}
                </div>
              )}
              <div
                style={font(theme, 'display', {
                  fontSize: 64,
                  lineHeight: 1.05,
                  color: c.text,
                  maxWidth: 1180,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                })}
              >
                {title}
              </div>
            </div>

            {/* Final margin summary pill */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                padding: '14px 26px',
                borderRadius: theme.radius.pill,
                background: c.surface,
                border: `${theme.hairline}px solid ${c.accent}`,
                boxShadow: glowy ? theme.glow(c.accent) : theme.shadow,
                opacity: clamp01(summaryIn),
                transform: `scale(${lerp(0.9, 1, clamp01(summaryIn))})`,
              }}
            >
              <span style={font(theme, 'label', {fontSize: 18, color: c.textMuted})}>
                {finalItem.label}
              </span>
              <span
                style={font(theme, 'display', {
                  fontSize: 34,
                  color: c.accent,
                  fontVariantNumeric: 'tabular-nums',
                })}
              >
                {finalPct}%
              </span>
            </div>
          </div>

          {/* Chart Card */}
          <div
            style={{
              position: 'absolute',
              left: cardX,
              top: cardY,
              width: cardW,
              height: cardH,
              borderRadius: theme.radius.card,
              background: c.surface,
              border: `${theme.hairline}px solid ${c.line}`,
              boxShadow: theme.shadow,
              opacity: cardIn,
              transform: `translateY(${(1 - cardIn) * 20}px)`,
              overflow: 'hidden',
            }}
          >
            <svg width={cardW} height={cardH} style={{position: 'absolute', inset: 0}}>
              {/* Gridlines + Y-axis labels */}
              {tickValues.map((tv, i) => {
                const y = yOf(tv);
                const isZero = Math.abs(tv) < 0.001;
                return (
                  <g key={i} opacity={axisIn}>
                    <line
                      x1={plotX}
                      y1={y}
                      x2={plotX + plotW * axisIn}
                      y2={y}
                      stroke={c.line}
                      strokeWidth={isZero ? Math.max(1.5, theme.hairline * 1.5) : theme.hairline}
                      strokeDasharray={isZero ? undefined : '4 6'}
                    />
                    <text
                      x={plotX - 20}
                      y={y + 6}
                      textAnchor="end"
                      fill={c.textDim}
                      style={font(theme, 'body', {fontSize: 20, fontVariantNumeric: 'tabular-nums'})}
                    >
                      {fmtVal(tv, prefix, suffix, false)}
                    </text>
                  </g>
                );
              })}

              {/* Dashed connector hairlines between consecutive bars */}
              {computed.map((item, i) => {
                if (i === 0) return null;
                const prev = computed[i - 1];
                const connStart = stepStart + i * stepGap - ts(0.22);
                const connP = ramp(t, connStart, ts(0.28), easeOut);
                if (connP <= 0) return null;
                const x1 = cxOf(i - 1) + barW / 2;
                const x2 = cxOf(i) - barW / 2;
                const y = yOf(prev.endLevel);
                return (
                  <line
                    key={`conn-${i}`}
                    x1={x1}
                    y1={y}
                    x2={lerp(x1, x2, connP)}
                    y2={y}
                    stroke={c.textMuted}
                    strokeOpacity={0.55}
                    strokeWidth={Math.max(1.5, theme.hairline * 1.5)}
                    strokeDasharray="6 6"
                  />
                );
              })}

              {/* Bars */}
              {computed.map((item, i) => {
                const at = stepStart + i * stepGap;
                const grow = clamp01(springAt(t, at, {damping: 17, stiffness: 135, fps}));
                const x = cxOf(i) - barW / 2;
                const yFrom = yOf(item.from);
                const yTo = yOf(item.to);
                const currYTo = lerp(yFrom, yTo, grow);
                const rectY = Math.min(yFrom, currYTo);
                const rectH = Math.max(0, Math.abs(currYTo - yFrom));

                const isStart = item.kind === 'start';
                const isTotal = item.kind === 'total';
                const isNeg = item.kind === 'delta' && item.value < 0;

                const fill = isTotal
                  ? c.accent
                  : isStart
                    ? c.text
                    : isNeg
                      ? c.negative
                      : c.positive;

                const r = Math.min(theme.radius.small, rectH / 2);

                return (
                  <g key={`bar-${i}`}>
                    {isTotal && grow > 0.05 && (
                      <rect
                        x={x - 12}
                        y={plotY - 12}
                        width={barW + 24}
                        height={plotH + 24}
                        rx={theme.radius.small}
                        fill={c.accent}
                        fillOpacity={0.07 * grow}
                        stroke={c.accent}
                        strokeOpacity={0.28 * grow}
                        strokeWidth={theme.hairline}
                      />
                    )}
                    {rectH > 0.5 && (
                      <rect
                        x={x}
                        y={rectY}
                        width={barW}
                        height={rectH}
                        rx={r}
                        fill={fill}
                        fillOpacity={isStart ? 0.88 : isTotal ? 1 : 0.92}
                        style={
                          isTotal && glowy
                            ? {filter: `drop-shadow(0 0 14px ${c.accent})`}
                            : undefined
                        }
                      />
                    )}
                    {/* Subtle baseline tick */}
                    <line
                      x1={cxOf(i)}
                      y1={zeroY}
                      x2={cxOf(i)}
                      y2={zeroY + 8}
                      stroke={c.line}
                      strokeWidth={theme.hairline}
                      opacity={axisIn}
                    />
                  </g>
                );
              })}
            </svg>

            {/* Value labels, percentage pills, and category labels */}
            {computed.map((item, i) => {
              const at = stepStart + i * stepGap;
              const grow = clamp01(springAt(t, at, {damping: 17, stiffness: 135, fps}));
              const numP = ramp(t, at, ts(0.42), easeOut);
              const labelIn = ramp(t, at - ts(0.05), ts(0.32), easeOut);

              const cx = cxOf(i);
              const topY = Math.min(yOf(item.from), yOf(item.to));
              const isStart = item.kind === 'start';
              const isTotal = item.kind === 'total';
              const isNeg = item.kind === 'delta' && item.value < 0;

              const animVal = item.value * numP;
              const pct = Math.round((item.value / baseVal) * 100);
              const pctStr = isStart || isTotal ? `${pct}%` : `${pct > 0 ? '+' : ''}${pct}%`;

              const valColor = isTotal
                ? c.accent
                : isStart
                  ? c.text
                  : isNeg
                    ? c.negative
                    : c.positive;

              const pillBg = isTotal
                ? c.accent
                : c.surface2;
              const pillText = isTotal ? c.onAccent : c.textMuted;

              return (
                <React.Fragment key={`lbl-${i}`}>
                  {/* Floating value + percentage pill above bar */}
                  <div
                    style={{
                      position: 'absolute',
                      left: cx,
                      top: Math.max(10, topY - 92),
                      transform: `translate(-50%, ${(1 - grow) * 14}px)`,
                      opacity: clamp01(grow * 1.4),
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 8,
                      pointerEvents: 'none',
                    }}
                  >
                    <div
                      style={font(theme, 'display', {
                        fontSize: isTotal ? 36 : 32,
                        lineHeight: 1,
                        color: valColor,
                        fontVariantNumeric: 'tabular-nums',
                        whiteSpace: 'nowrap',
                      })}
                    >
                      {fmtVal(animVal, prefix, suffix, item.kind === 'delta')}
                    </div>
                    <div
                      style={font(theme, 'label', {
                        fontSize: 16,
                        lineHeight: 1,
                        padding: '5px 12px',
                        borderRadius: theme.radius.pill,
                        background: pillBg,
                        color: pillText,
                        border: isTotal ? 'none' : `${theme.hairline}px solid ${c.line}`,
                        fontVariantNumeric: 'tabular-nums',
                        whiteSpace: 'nowrap',
                      })}
                    >
                      {pctStr}
                    </div>
                  </div>

                  {/* Category label below X-axis */}
                  <div
                    style={font(theme, 'body', {
                      position: 'absolute',
                      left: cx,
                      top: plotY + plotH + 26,
                      width: slotW - 16,
                      transform: `translate(-50%, ${(1 - labelIn) * 10}px)`,
                      opacity: labelIn,
                      textAlign: 'center',
                      fontSize: 26,
                      fontWeight: isTotal ? 800 : 600,
                      color: isTotal ? c.accent : c.text,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    })}
                  >
                    {item.label}
                  </div>
                </React.Fragment>
              );
            })}

            {/* Subtle footer baseline note */}
            <div
              style={font(theme, 'label', {
                position: 'absolute',
                left: plotX,
                bottom: 24,
                fontSize: 16,
                color: c.textDim,
                opacity: axisIn,
              })}
            >
              {flat ? 'VALUES IN THOUSANDS · SHARE OF GROSS REVENUE' : 'Share of gross revenue shown per step'}
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <WaterfallBridge
      theme={theme}
      eyebrow="UNIT ECONOMICS"
      title="Monthly P&L Bridge"
      prefix="$"
      suffix="K"
      steps={DEFAULT_STEPS}
    />
  );
}
