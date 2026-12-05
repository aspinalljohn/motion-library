import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {
  useT, useDur, useFps, ramp, springAt, easeOut, easeOutExpo, easeInOut, easeIn, lerp, clamp01, useTimeScale,
} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';

export const meta = {
  slug: 'scatter-bubble-drift',
  name: 'Scatter Bubble Drift',
  category: 'Data',
  kind: 'scene',
  purpose: 'Clean X/Y scatter plot with a highlighted target-zone quadrant where sized bubbles spring in at before coordinates, drift smoothly to after coordinates with dashed trails, and spotlight a hero bubble.',
  whenToUse: 'When showing a portfolio of SKUs, campaigns, or pages moving from weak performance into a target quadrant after an optimization.',
  avoid: 'More than 12 bubbles (trails tangle), or datasets where before-and-after movement is not the story.',
  durationInFrames: 180,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'eyebrow', type: 'string', default: "'PORTFOLIO SHIFT'", description: 'Small uppercase label above the title.'},
    {name: 'title', type: 'string', default: "'SKU Margin vs. Conversion'", description: 'Main heading top-left.'},
    {name: 'xLabel', type: 'string', default: "'Conversion Rate (%)'", description: 'X-axis label.'},
    {name: 'yLabel', type: 'string', default: "'Net Margin (%)'", description: 'Y-axis label.'},
    {name: 'targetLabel', type: 'string', default: "'TARGET ZONE'", description: 'Label inside the highlighted top-right quadrant.'},
    {name: 'bubbles', type: 'Array<{label, x0, y0, x1, y1, size, hero?, callout?}>', default: '8 SKU bubbles', description: 'Normalized 0..100 before/after coordinates, size (1..5), and optional hero callout.'},
  ],
  sources: [
    {
      creator: 'Motion Library',
      videoId: 'round3-data-viz',
      t: '0:00',
      seconds: 0,
      note: 'Before/after scatter bubble drift into a highlighted target quadrant with motion trails and hero bubble callout.',
    },
  ],
};

const DEFAULT_BUBBLES = [
  {label: 'SKU-A', x0: 26, y0: 34, x1: 76, y1: 78, size: 4.6, hero: true, callout: 'Hero SKU · +14% Margin'},
  {label: 'SKU-B', x0: 18, y0: 48, x1: 62, y1: 68, size: 3.4},
  {label: 'SKU-C', x0: 38, y0: 28, x1: 70, y1: 58, size: 3.0},
  {label: 'SKU-D', x0: 44, y0: 52, x1: 84, y1: 66, size: 2.6},
  {label: 'SKU-E', x0: 14, y0: 22, x1: 42, y1: 46, size: 2.4},
  {label: 'SKU-F', x0: 54, y0: 30, x1: 66, y1: 44, size: 2.2},
  {label: 'SKU-G', x0: 28, y0: 56, x1: 56, y1: 56, size: 2.9},
  {label: 'SKU-H', x0: 22, y0: 18, x1: 34, y1: 28, size: 1.9},
];

export default function ScatterBubbleDrift({
  theme: th = 'studio',
  eyebrow = 'PORTFOLIO SHIFT',
  title = 'SKU Margin vs. Conversion',
  xLabel = 'Conversion Rate (%)',
  yLabel = 'Net Margin (%)',
  targetLabel = 'TARGET ZONE',
  bubbles = DEFAULT_BUBBLES,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const ts = useTimeScale(6);
  const {width: W, height: H} = useVideoConfig();
  const u = Math.min(W / 1920, H / 1080);

  const glowy = theme.glow(c.accent) !== 'none';
  const items = (bubbles && bubbles.length ? bubbles : DEFAULT_BUBBLES).slice(0, 12);

  // Layout (1920x1080 design space).
  const cardX = 110;
  const cardY = 230;
  const cardW = 1700;
  const cardH = 740;

  const plotX = 148;
  const plotY = 64;
  const plotW = cardW - 220;
  const plotH = 564;

  const px = (v) => plotX + (clamp01(v / 100)) * plotW;
  const py = (v) => plotY + plotH - (clamp01(v / 100)) * plotH;

  // Target zone quadrant: x >= 50, y >= 50.
  const tzX = px(50);
  const tzY = py(100);
  const tzW = px(100) - px(50);
  const tzH = py(50) - py(100);

  // Timeline.
  const headIn = ramp(t, 0, ts(0.45), easeOutExpo);
  const cardIn = ramp(t, ts(0.08), ts(0.45), easeOut);
  const axisIn = ramp(t, ts(0.18), ts(0.45), easeOut);
  const driftStart = ts(1.55);
  const driftDur = ts(1.75);
  const drift = ramp(t, driftStart, driftDur, easeInOut);
  const calloutIn = springAt(t, driftStart + driftDur - ts(0.25), {damping: 15, stiffness: 160, fps});
  const exit = ramp(t, dur - 0.45, 0.45, easeIn);

  const heroItem = items.find((b) => b.hero) || items[0];
  const heroX = px(lerp(heroItem.x0, heroItem.x1, drift));
  const heroY = py(lerp(heroItem.y0, heroItem.y1, drift));
  const heroR = 14 + heroItem.size * 8;

  const isAfter = drift > 0.55;

  const xTicks = [0, 25, 50, 75, 100];
  const yTicks = [0, 25, 50, 75, 100];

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

            {/* State pill: BEFORE -> AFTER */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '12px 24px',
                borderRadius: theme.radius.pill,
                background: c.surface,
                border: `${theme.hairline}px solid ${isAfter ? c.accent : c.line}`,
                boxShadow: theme.shadow,
              }}
            >
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: theme.radius.pill,
                  background: isAfter ? c.accent : c.textMuted,
                }}
              />
              <span
                style={font(theme, 'label', {
                  fontSize: 18,
                  color: isAfter ? c.accent : c.textMuted,
                })}
              >
                {isAfter ? 'AFTER OPTIMIZATION' : 'BASELINE STATE'}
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
              {/* Target Zone Quadrant */}
              <g opacity={axisIn}>
                <rect
                  x={tzX}
                  y={tzY}
                  width={tzW}
                  height={tzH}
                  fill={c.positive}
                  fillOpacity={0.075}
                  stroke={c.positive}
                  strokeOpacity={0.35}
                  strokeWidth={1.5}
                  strokeDasharray="7 7"
                />
              </g>

              {/* Gridlines & ticks */}
              {xTicks.map((tv, i) => {
                const x = px(tv);
                return (
                  <g key={`xg-${i}`} opacity={axisIn}>
                    <line
                      x1={x}
                      y1={plotY}
                      x2={x}
                      y2={plotY + plotH}
                      stroke={c.line}
                      strokeWidth={i === 0 ? Math.max(1.5, theme.hairline * 1.5) : theme.hairline}
                      strokeDasharray={i === 0 ? undefined : '4 6'}
                    />
                    <text
                      x={x}
                      y={plotY + plotH + 34}
                      textAnchor="middle"
                      fill={c.textDim}
                      style={font(theme, 'body', {fontSize: 19, fontVariantNumeric: 'tabular-nums'})}
                    >
                      {Math.round(tv * 0.25)}%
                    </text>
                  </g>
                );
              })}

              {yTicks.map((tv, i) => {
                const y = py(tv);
                return (
                  <g key={`yg-${i}`} opacity={axisIn}>
                    <line
                      x1={plotX}
                      y1={y}
                      x2={plotX + plotW}
                      y2={y}
                      stroke={c.line}
                      strokeWidth={i === 0 ? Math.max(1.5, theme.hairline * 1.5) : theme.hairline}
                      strokeDasharray={i === 0 ? undefined : '4 6'}
                    />
                    <text
                      x={plotX - 20}
                      y={y + 6}
                      textAnchor="end"
                      fill={c.textDim}
                      style={font(theme, 'body', {fontSize: 19, fontVariantNumeric: 'tabular-nums'})}
                    >
                      {Math.round(tv * 0.4)}%
                    </text>
                  </g>
                );
              })}

              {/* Motion trails (ghost origin + dashed path) */}
              {items.map((b, i) => {
                const x0 = px(b.x0);
                const y0 = py(b.y0);
                const cx = px(lerp(b.x0, b.x1, drift));
                const cy = py(lerp(b.y0, b.y1, drift));
                const r = 14 + b.size * 8;
                const trailOp = ramp(t, driftStart, ts(0.4), easeOut);
                if (trailOp <= 0.01) return null;

                const isHero = !!b.hero;
                const col = isHero ? c.accent : b.x1 >= 50 && b.y1 >= 50 ? c.positive : c.textMuted;

                return (
                  <g key={`trail-${i}`} opacity={trailOp}>
                    <circle
                      cx={x0}
                      cy={y0}
                      r={r * 0.65}
                      fill="none"
                      stroke={col}
                      strokeOpacity={isHero ? 0.45 : 0.25}
                      strokeWidth={1.5}
                      strokeDasharray="4 4"
                    />
                    <line
                      x1={x0}
                      y1={y0}
                      x2={cx}
                      y2={cy}
                      stroke={col}
                      strokeOpacity={isHero ? 0.72 : 0.35}
                      strokeWidth={isHero ? 2.8 : 1.8}
                      strokeDasharray="6 6"
                    />
                  </g>
                );
              })}

              {/* Bubbles */}
              {items.map((b, i) => {
                const popAt = ts(0.3 + i * 0.08);
                const pop = clamp01(springAt(t, popAt, {damping: 14, stiffness: 165, fps}));
                if (pop <= 0.01) return null;

                const curX = lerp(b.x0, b.x1, drift);
                const curY = lerp(b.y0, b.y1, drift);
                const cx = px(curX);
                const cy = py(curY);
                const r = (14 + b.size * 8) * pop;
                const inZone = curX >= 50 && curY >= 50;
                const isHero = !!b.hero;

                const fill = isHero ? c.accent : inZone ? c.positive : c.textMuted;

                return (
                  <g key={`bubble-${i}`}>
                    {isHero && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={r + 12}
                        fill="none"
                        stroke={c.accent}
                        strokeOpacity={0.45 * clamp01(calloutIn)}
                        strokeWidth={2}
                      />
                    )}
                    <circle
                      cx={cx}
                      cy={cy}
                      r={r}
                      fill={fill}
                      fillOpacity={isHero ? 0.92 : inZone ? 0.72 : 0.42}
                      stroke={isHero ? c.text : fill}
                      strokeOpacity={isHero ? 0.9 : 0.85}
                      strokeWidth={isHero ? 2.5 : 1.5}
                      style={isHero && glowy ? {filter: `drop-shadow(0 0 14px ${c.accent})`} : undefined}
                    />
                    {r > 22 && (
                      <text
                        x={cx}
                        y={cy + 6}
                        textAnchor="middle"
                        fill={isHero ? c.onAccent : c.bg}
                        style={font(theme, 'label', {fontSize: 14, fontWeight: 700})}
                      >
                        {b.label}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Leader line for hero callout */}
              {calloutIn > 0.02 && (
                <line
                  x1={heroX - heroR - 10}
                  y1={heroY - heroR * 0.4}
                  x2={heroX - heroR - 66}
                  y2={heroY - heroR * 0.4 - 22}
                  stroke={c.accent}
                  strokeWidth={2}
                  opacity={clamp01(calloutIn)}
                />
              )}
            </svg>

            {/* Target Zone label */}
            <div
              style={font(theme, 'label', {
                position: 'absolute',
                left: tzX + tzW - 22,
                top: tzY + 18,
                transform: 'translateX(-100%)',
                fontSize: 17,
                color: c.positive,
                opacity: axisIn * 0.9,
                whiteSpace: 'nowrap',
              })}
            >
              {targetLabel}
            </div>

            {/* Hero Bubble Callout Card */}
            {heroItem.callout && (
              <div
                style={{
                  position: 'absolute',
                  left: heroX - heroR - 70,
                  top: heroY - heroR * 0.4 - 22,
                  transform: `translate(-100%, -50%) scale(${lerp(0.9, 1, clamp01(calloutIn))})`,
                  transformOrigin: 'right center',
                  opacity: clamp01(calloutIn),
                  padding: '12px 20px',
                  borderRadius: theme.radius.small,
                  background: c.bg2,
                  border: `2px solid ${c.accent}`,
                  boxShadow: glowy ? theme.glow(c.accent) : theme.shadow,
                  whiteSpace: 'nowrap',
                }}
              >
                <div style={font(theme, 'label', {fontSize: 14, color: c.accent, marginBottom: 4})}>
                  TOP MOVER
                </div>
                <div style={font(theme, 'body', {fontSize: 22, fontWeight: 700, color: c.text})}>
                  {heroItem.callout}
                </div>
              </div>
            )}

            {/* Axis Titles */}
            <div
              style={font(theme, 'label', {
                position: 'absolute',
                left: plotX + plotW / 2,
                bottom: 22,
                transform: 'translateX(-50%)',
                fontSize: 18,
                color: c.textMuted,
                opacity: axisIn,
              })}
            >
              {xLabel}
            </div>
            <div
              style={font(theme, 'label', {
                position: 'absolute',
                left: 34,
                top: plotY + plotH / 2,
                transform: 'translate(-50%, -50%) rotate(-90deg)',
                fontSize: 18,
                color: c.textMuted,
                opacity: axisIn,
                whiteSpace: 'nowrap',
              })}
            >
              {yLabel}
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <ScatterBubbleDrift
      theme={theme}
      eyebrow="PORTFOLIO SHIFT"
      title="SKU Margin vs. Conversion"
      xLabel="Conversion Rate (%)"
      yLabel="Net Margin (%)"
      targetLabel="TARGET ZONE"
      bubbles={DEFAULT_BUBBLES}
    />
  );
}
