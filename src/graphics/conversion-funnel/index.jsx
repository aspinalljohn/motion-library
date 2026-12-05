import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {
  useT, useDur, useFps, ramp, springAt, easeOut, easeOutExpo, easeIn, lerp, clamp01, useTimeScale,
} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';

export const meta = {
  slug: 'conversion-funnel',
  name: 'Conversion Funnel',
  category: 'Data',
  kind: 'scene',
  purpose: 'Multi-stage narrowing trapezoid funnel that builds top to bottom with count-up volume, stage-to-stage conversion pills, and a clear bottleneck highlight on the biggest drop-off.',
  whenToUse: 'When walking through a buyer journey, ad-to-order funnel, or onboarding flow and pinpointing the exact stage leaking the most conversions.',
  avoid: 'More than 5 stages (trapezoids flatten out), or non-sequential metrics that are not subsets of the previous stage.',
  durationInFrames: 180,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'eyebrow', type: 'string', default: "'SHOPPER JOURNEY'", description: 'Small uppercase label above the title.'},
    {name: 'title', type: 'string', default: "'Listing Conversion Funnel'", description: 'Main heading top-left.'},
    {name: 'stages', type: 'Array<{label, value, rateLabel?}>', default: '4 funnel stages', description: 'Top-to-bottom stages with counts and optional rate labels.'},
    {name: 'bottleneckIndex', type: 'number | null', default: 'null', description: 'Index (1..n-1) of the stage to flag as bottleneck; null auto-detects lowest conversion rate.'},
    {name: 'bottleneckTag', type: 'string', default: "'BIGGEST DROP-OFF'", description: 'Callout badge label on the bottleneck stage.'},
  ],
  sources: [
    {
      creator: 'Motion Library',
      videoId: 'round3-data-viz',
      t: '0:00',
      seconds: 0,
      note: 'Narrowing trapezoid funnel with staggered top-to-bottom reveal, right-side conversion pills, and bottleneck callout.',
    },
  ],
};

const DEFAULT_STAGES = [
  {label: 'Impressions', value: 120000},
  {label: 'Clicks', value: 4800, rateLabel: 'CTR'},
  {label: 'Add to Cart', value: 768, rateLabel: 'ATC'},
  {label: 'Orders', value: 230, rateLabel: 'CVR'},
];

const fmtRate = (r) => (r >= 10 ? `${r.toFixed(1)}%` : `${r.toFixed(1)}%`);

export default function ConversionFunnel({
  theme: th = 'studio',
  eyebrow = 'SHOPPER JOURNEY',
  title = 'Listing Conversion Funnel',
  stages = DEFAULT_STAGES,
  bottleneckIndex = null,
  bottleneckTag = 'BIGGEST DROP-OFF',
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
  const list = (stages && stages.length >= 2 ? stages : DEFAULT_STAGES).slice(0, 5);
  const n = list.length;

  // Stage-to-stage conversion rates.
  const rates = list.map((st, i) => {
    if (i === 0) return 100;
    const prev = Math.max(1, list[i - 1].value);
    return (st.value / prev) * 100;
  });

  // Identify bottleneck stage (1..n-1).
  let bIdx = bottleneckIndex;
  if (bIdx === null || bIdx === undefined || bIdx < 1 || bIdx >= n) {
    let minRate = Infinity;
    bIdx = 1;
    for (let i = 1; i < n; i++) {
      if (rates[i] < minRate) {
        minRate = rates[i];
        bIdx = i;
      }
    }
  }

  const overallRate = (list[n - 1].value / Math.max(1, list[0].value)) * 100;

  // Layout (1920x1080 design space).
  const cardX = 110;
  const cardY = 230;
  const cardW = 1700;
  const cardH = 740;

  const funnelCenterX = 590;
  const maxTopW = 940;
  const minBotW = 360;
  const startY = 72;
  const stageGap = 20;
  const stageH = (cardH - startY * 2 - stageGap * (n - 1)) / n;

  // Width interpolation for narrowing trapezoids.
  const widthAt = (level) => lerp(maxTopW, minBotW, level / n);

  const pillsX = 1160;
  const pillW = 450;

  // Timeline.
  const headIn = ramp(t, 0, ts(0.45), easeOutExpo);
  const cardIn = ramp(t, ts(0.08), ts(0.45), easeOut);
  const stageStart = ts(0.32);
  const stageStep = ts(0.62);
  const lastAt = stageStart + (n - 1) * stageStep;
  const bottleneckIn = springAt(t, stageStart + bIdx * stageStep + ts(0.35), {damping: 14, stiffness: 170, fps});
  const overallIn = springAt(t, lastAt + ts(0.35), {damping: 16, stiffness: 150, fps});
  const exit = ramp(t, dur - 0.45, 0.45, easeIn);

  const stageFills = [c.surface2, c.surface2, c.surface2, c.accent, c.positive];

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

            {/* Overall conversion summary pill */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                padding: '14px 26px',
                borderRadius: theme.radius.pill,
                background: c.surface,
                border: `${theme.hairline}px solid ${c.line}`,
                boxShadow: theme.shadow,
                opacity: clamp01(overallIn),
                transform: `scale(${lerp(0.92, 1, clamp01(overallIn))})`,
              }}
            >
              <span style={font(theme, 'label', {fontSize: 18, color: c.textMuted})}>
                OVERALL CVR
              </span>
              <span
                style={font(theme, 'display', {
                  fontSize: 34,
                  color: c.positive,
                  fontVariantNumeric: 'tabular-nums',
                })}
              >
                {overallRate.toFixed(2)}%
              </span>
            </div>
          </div>

          {/* Main Card */}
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
            {/* Funnel SVG */}
            <svg width={cardW} height={cardH} style={{position: 'absolute', inset: 0}}>
              {list.map((st, i) => {
                const at = stageStart + i * stageStep;
                const p = clamp01(springAt(t, at, {damping: 18, stiffness: 140, fps}));
                const yTop = startY + i * (stageH + stageGap);
                const currH = stageH * p;
                const yBot = yTop + currH;

                const wTop = widthAt(i);
                const wBotFull = widthAt(i + 1);
                const wBot = lerp(wTop, wBotFull, p);

                const xTL = funnelCenterX - wTop / 2;
                const xTR = funnelCenterX + wTop / 2;
                const xBR = funnelCenterX + wBot / 2;
                const xBL = funnelCenterX - wBot / 2;

                const isBottleneck = i === bIdx;
                const isLast = i === n - 1;
                const fill = isLast ? c.accent : stageFills[i % stageFills.length];
                const stroke = isBottleneck
                  ? c.warning
                  : isLast
                    ? c.accent
                    : c.line;

                const d = `M ${xTL} ${yTop} L ${xTR} ${yTop} L ${xBR} ${yBot} L ${xBL} ${yBot} Z`;

                // Connector from right edge midpoint of this stage to conversion pill.
                const connP = i > 0 ? ramp(t, at + ts(0.18), ts(0.32), easeOut) : 0;
                const edgeX = (xTR + xBR) / 2;
                const midY = yTop + stageH / 2;

                return (
                  <g key={`stage-${i}`}>
                    {p > 0.01 && (
                      <>
                        <path
                          d={d}
                          fill={fill}
                          fillOpacity={isLast ? 0.95 : 1 - i * 0.08}
                          stroke={stroke}
                          strokeWidth={isBottleneck ? 3 : Math.max(1.5, theme.hairline * 1.5)}
                          strokeDasharray={isBottleneck ? '10 6' : undefined}
                          style={
                            isLast && glowy
                              ? {filter: `drop-shadow(0 0 16px ${c.accent})`}
                              : isBottleneck && glowy
                                ? {filter: `drop-shadow(0 0 12px ${c.warning})`}
                                : undefined
                          }
                        />
                        {/* Left accent strip on bottleneck */}
                        {isBottleneck && (
                          <path
                            d={`M ${xTL} ${yTop} L ${xTL + 10} ${yTop} L ${xBL + 10} ${yBot} L ${xBL} ${yBot} Z`}
                            fill={c.warning}
                            opacity={clamp01(bottleneckIn)}
                          />
                        )}
                      </>
                    )}

                    {/* Connector line to right-side conversion pill */}
                    {i > 0 && connP > 0 && (
                      <g opacity={connP}>
                        <line
                          x1={edgeX + 12}
                          y1={midY}
                          x2={lerp(edgeX + 12, pillsX - 16, connP)}
                          y2={midY}
                          stroke={isBottleneck ? c.warning : c.line}
                          strokeWidth={isBottleneck ? 2.5 : Math.max(1.5, theme.hairline * 1.5)}
                          strokeDasharray={isBottleneck ? undefined : '5 5'}
                        />
                        <circle
                          cx={edgeX + 12}
                          cy={midY}
                          r={5}
                          fill={isBottleneck ? c.warning : c.textMuted}
                        />
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>

            {/* Stage text overlays inside trapezoids */}
            {list.map((st, i) => {
              const at = stageStart + i * stageStep;
              const p = clamp01(springAt(t, at, {damping: 18, stiffness: 140, fps}));
              const numP = ramp(t, at + ts(0.06), ts(0.5), easeOut);
              const yTop = startY + i * (stageH + stageGap);
              const wMid = (widthAt(i) + widthAt(i + 1)) / 2;
              const isLast = i === n - 1;
              const isBottleneck = i === bIdx;

              const animVal = Math.round(st.value * numP);
              const textColor = isLast ? c.onAccent : c.text;
              const subColor = isLast ? c.onAccent : c.textMuted;

              return (
                <div
                  key={`text-${i}`}
                  style={{
                    position: 'absolute',
                    left: funnelCenterX - wMid / 2 + 44,
                    top: yTop,
                    width: wMid - 88,
                    height: stageH,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    opacity: clamp01(p * 1.3),
                    transform: `translateY(${(1 - p) * 12}px)`,
                    pointerEvents: 'none',
                  }}
                >
                  <div style={{display: 'flex', alignItems: 'center', gap: 14, minWidth: 0}}>
                    <span
                      style={font(theme, 'label', {
                        fontSize: 16,
                        color: isBottleneck ? c.warning : subColor,
                        opacity: isLast ? 0.85 : 1,
                        fontVariantNumeric: 'tabular-nums',
                      })}
                    >
                      0{i + 1}
                    </span>
                    <span
                      style={font(theme, 'body', {
                        fontSize: 30,
                        fontWeight: 700,
                        color: textColor,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      })}
                    >
                      {st.label}
                    </span>
                  </div>

                  <div
                    style={font(theme, 'display', {
                      fontSize: 40,
                      lineHeight: 1,
                      color: textColor,
                      fontVariantNumeric: 'tabular-nums',
                      whiteSpace: 'nowrap',
                    })}
                  >
                    {animVal.toLocaleString('en-US')}
                  </div>
                </div>
              );
            })}

            {/* Right-side conversion rate pills + bottleneck callout */}
            {list.map((st, i) => {
              if (i === 0) return null;
              const at = stageStart + i * stageStep + ts(0.22);
              const p = clamp01(springAt(t, at, {damping: 16, stiffness: 160, fps}));
              const yTop = startY + i * (stageH + stageGap);
              const midY = yTop + stageH / 2;
              const isBottleneck = i === bIdx;
              const rate = rates[i];
              const dropPct = Math.max(0, 100 - rate);

              return (
                <div
                  key={`pill-${i}`}
                  style={{
                    position: 'absolute',
                    left: pillsX,
                    top: midY,
                    width: pillW,
                    transform: `translate(0, -50%) translateX(${(1 - p) * 24}px)`,
                    opacity: p,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  {isBottleneck && (
                    <div
                      style={{
                        alignSelf: 'flex-start',
                        padding: '5px 12px',
                        borderRadius: theme.radius.pill,
                        background: c.warning,
                        color: '#101113',
                        ...font(theme, 'label', {fontSize: 14, fontWeight: 800, letterSpacing: '0.1em'}),
                        opacity: clamp01(bottleneckIn),
                        transform: `scale(${lerp(0.88, 1, clamp01(bottleneckIn))})`,
                        transformOrigin: 'left center',
                      }}
                    >
                      {bottleneckTag}
                    </div>
                  )}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '16px 24px',
                      borderRadius: theme.radius.small,
                      background: isBottleneck ? c.surface2 : c.bg2,
                      border: `${isBottleneck ? 2 : theme.hairline}px solid ${isBottleneck ? c.warning : c.line}`,
                      boxShadow: isBottleneck && glowy ? `0 0 18px ${c.warning}` : 'none',
                    }}
                  >
                    <div style={{display: 'flex', flexDirection: 'column', gap: 4}}>
                      <span style={font(theme, 'label', {fontSize: 15, color: isBottleneck ? c.warning : c.textMuted})}>
                        {st.rateLabel ? `${st.rateLabel} · STEP RATE` : 'STEP CONVERSION'}
                      </span>
                      <span style={font(theme, 'body', {fontSize: 18, color: c.textDim})}>
                        -{dropPct.toFixed(1)}% drop-off
                      </span>
                    </div>
                    <div
                      style={font(theme, 'display', {
                        fontSize: 38,
                        lineHeight: 1,
                        color: isBottleneck ? c.warning : c.text,
                        fontVariantNumeric: 'tabular-nums',
                      })}
                    >
                      {fmtRate(rate * ramp(t, at, ts(0.4), easeOut))}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Top-right baseline reference badge for stage 1 */}
            <div
              style={{
                position: 'absolute',
                left: pillsX,
                top: startY + stageH / 2,
                transform: 'translateY(-50%)',
                opacity: ramp(t, stageStart + ts(0.2), ts(0.35), easeOut),
              }}
            >
              <div style={font(theme, 'label', {fontSize: 16, color: c.textDim})}>
                ENTRY TRAFFIC · 100% BASELINE
              </div>
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <ConversionFunnel
      theme={theme}
      eyebrow="SHOPPER JOURNEY"
      title="Listing Conversion Funnel"
      stages={DEFAULT_STAGES}
      bottleneckIndex={1}
      bottleneckTag="BIGGEST DROP-OFF"
    />
  );
}
