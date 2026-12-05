import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {
  useT, useDur, useFps, ramp, springAt, easeOut, easeOutExpo, easeIn, lerp, clamp01, useTimeScale,
} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';

export const meta = {
  slug: 'sankey-flow',
  name: 'Sankey Flow',
  category: 'Data',
  kind: 'scene',
  purpose: 'Proportional SVG Sankey diagram splitting one left-side source node into 4 to 5 destination nodes via smooth cubic Bezier bands that draw left-to-right with subtle traveling pulse dots.',
  whenToUse: 'When showing how a single pool of revenue, budget, traffic, or time splits across competing destinations and where the biggest share lands.',
  avoid: 'More than 6 destination nodes (thin ribbons become hard to read), or negative flows.',
  durationInFrames: 180,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'eyebrow', type: 'string', default: "'REVENUE ALLOCATION'", description: 'Small uppercase label above the title.'},
    {name: 'title', type: 'string', default: "'Where Every $100 Goes'", description: 'Main heading top-left.'},
    {name: 'sourceLabel', type: 'string', default: "'Gross Revenue'", description: 'Label for the left source node.'},
    {name: 'prefix', type: 'string', default: "'$'", description: 'Currency or unit prefix.'},
    {name: 'suffix', type: 'string', default: "''", description: 'Optional unit suffix (e.g. K, M).'},
    {name: 'targets', type: 'Array<{label, value, highlight?, tone?}>', default: '5 revenue split nodes', description: 'Destination nodes; tone can be positive, negative, warning, muted, or accent.'},
  ],
  sources: [
    {
      creator: 'Motion Library',
      videoId: 'round3-data-viz',
      t: '0:00',
      seconds: 0,
      note: 'Proportional single-source Sankey split with left-to-right cubic Bezier ribbons and glowing flow pulses.',
    },
  ],
};

const DEFAULT_TARGETS = [
  {label: 'COGS', value: 28, tone: 'negative'},
  {label: 'FBA & Fulfillment', value: 24, tone: 'accent2'},
  {label: 'Paid Ads', value: 19, tone: 'muted'},
  {label: 'Net Profit', value: 21, highlight: true, tone: 'accent'},
  {label: 'Returns & Misc', value: 8, tone: 'muted'},
];

// Point along cubic Bezier from (x0,y0) to (x1,y1) with horizontal handles at midX.
function bezierPoint(x0, y0, x1, y1, u) {
  const mx = (x0 + x1) / 2;
  const inv = 1 - u;
  const x = inv * inv * inv * x0 + 3 * inv * inv * u * mx + 3 * inv * u * u * mx + u * u * u * x1;
  const y = inv * inv * inv * y0 + 3 * inv * inv * u * y0 + 3 * inv * u * u * y1 + u * u * u * y1;
  return [x, y];
}

export default function SankeyFlow({
  theme: th = 'studio',
  eyebrow = 'REVENUE ALLOCATION',
  title = 'Where Every $100 Goes',
  sourceLabel = 'Gross Revenue',
  prefix = '$',
  suffix = '',
  targets = DEFAULT_TARGETS,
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
  const list = (targets && targets.length ? targets : DEFAULT_TARGETS).slice(0, 6);
  const total = Math.max(1, list.reduce((acc, item) => acc + Math.max(0, item.value), 0));

  // Layout inside card (1920x1080 design space).
  const cardX = 110;
  const cardY = 230;
  const cardW = 1700;
  const cardH = 740;

  const srcX = 330;
  const nodeW = 30;
  const dstX = 1140;
  const srcH = 480;
  const srcY = (cardH - srcH) / 2;

  const dstGap = 24;
  const dstTotalH = srcH + dstGap * (list.length - 1);
  const dstStartY = (cardH - dstTotalH) / 2;

  const toneColor = (item) => {
    if (item.highlight || item.tone === 'accent') return c.accent;
    if (item.tone === 'accent2') return c.accent2;
    if (item.tone === 'positive') return c.positive;
    if (item.tone === 'negative') return c.negative;
    if (item.tone === 'warning') return c.warning;
    return c.textMuted;
  };

  // Compute source slices & destination boxes.
  let sy = srcY;
  let dy = dstStartY;
  const bands = list.map((item, idx) => {
    const share = Math.max(0, item.value) / total;
    const h = Math.max(18, share * srcH);
    const sTop = sy;
    const sBot = sy + h;
    sy = sBot;

    const dTop = dy;
    const dBot = dy + h;
    dy = dBot + dstGap;

    return {
      ...item,
      idx,
      share,
      pct: Math.round(share * 100),
      color: toneColor(item),
      sTop,
      sBot,
      dTop,
      dBot,
      h,
    };
  });

  // Timeline.
  const headIn = ramp(t, 0, ts(0.45), easeOutExpo);
  const cardIn = ramp(t, ts(0.08), ts(0.45), easeOut);
  const srcIn = springAt(t, ts(0.2), {damping: 18, stiffness: 140, fps});
  const srcNumP = ramp(t, ts(0.25), ts(0.6), easeOut);
  const exit = ramp(t, dur - 0.45, 0.45, easeIn);

  const flowX0 = srcX + nodeW;
  const flowX1 = dstX;
  const flowW = flowX1 - flowX0;
  const midX = (flowX0 + flowX1) / 2;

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
              opacity: headIn,
              transform: `translateY(${(1 - headIn) * 18}px)`,
            }}
          >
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
                maxWidth: 1400,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              })}
            >
              {title}
            </div>
          </div>

          {/* Card */}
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
              <defs>
                {bands.map((b) => {
                  const drawP = ramp(t, ts(0.55 + b.idx * 0.24), ts(0.95), easeOutExpo);
                  return (
                    <clipPath key={`clip-${b.idx}`} id={`sankey-clip-${b.idx}`}>
                      <rect x={flowX0} y={0} width={Math.max(0, flowW * drawP)} height={cardH} />
                    </clipPath>
                  );
                })}
              </defs>

              {/* Left source node */}
              <rect
                x={srcX}
                y={srcY + (srcH * (1 - clamp01(srcIn))) / 2}
                width={nodeW}
                height={Math.max(0, srcH * clamp01(srcIn))}
                rx={Math.min(theme.radius.small, 8)}
                fill={c.text}
                fillOpacity={0.92}
              />

              {/* Cubic Bezier bands + traveling pulse dots */}
              {bands.map((b) => {
                const drawP = ramp(t, ts(0.55 + b.idx * 0.24), ts(0.95), easeOutExpo);
                const bandD = [
                  `M ${flowX0} ${b.sTop}`,
                  `C ${midX} ${b.sTop}, ${midX} ${b.dTop}, ${flowX1} ${b.dTop}`,
                  `L ${flowX1} ${b.dBot}`,
                  `C ${midX} ${b.dBot}, ${midX} ${b.sBot}, ${flowX0} ${b.sBot}`,
                  'Z',
                ].join(' ');

                const centerY0 = (b.sTop + b.sBot) / 2;
                const centerY1 = (b.dTop + b.dBot) / 2;
                const centerLineD = `M ${flowX0} ${centerY0} C ${midX} ${centerY0}, ${midX} ${centerY1}, ${flowX1} ${centerY1}`;

                const nodeIn = clamp01(springAt(t, ts(1.15 + b.idx * 0.24), {damping: 16, stiffness: 160, fps}));

                // 2 deterministic pulse dots per band.
                const pulses = [0, 0.5].map((phase, pIdx) => {
                  const speed = 0.36;
                  const pu = (t * speed + phase + b.idx * 0.17) % 1;
                  if (pu > drawP || drawP < 0.2) return null;
                  const [px, py] = bezierPoint(flowX0, centerY0, flowX1, centerY1, pu);
                  const edgeFade = Math.min(clamp01(pu / 0.12), clamp01((1 - pu) / 0.12));
                  return {px, py, opacity: edgeFade * (b.highlight ? 0.95 : 0.72), key: pIdx};
                }).filter(Boolean);

                return (
                  <g key={`band-${b.idx}`}>
                    <g clipPath={`url(#sankey-clip-${b.idx})`}>
                      <path
                        d={bandD}
                        fill={b.color}
                        fillOpacity={b.highlight ? 0.42 : 0.24}
                      />
                      <path
                        d={centerLineD}
                        fill="none"
                        stroke={b.color}
                        strokeOpacity={b.highlight ? 0.65 : 0.35}
                        strokeWidth={b.highlight ? 2 : 1.25}
                      />
                      {pulses.map((dot) => (
                        <g key={dot.key} opacity={dot.opacity}>
                          <circle cx={dot.px} cy={dot.py} r={b.highlight ? 11 : 8} fill={b.color} fillOpacity={0.28} />
                          <circle
                            cx={dot.px}
                            cy={dot.py}
                            r={b.highlight ? 5 : 3.8}
                            fill={b.highlight ? c.accent : c.text}
                            style={glowy && b.highlight ? {filter: `drop-shadow(0 0 8px ${c.accent})`} : undefined}
                          />
                        </g>
                      ))}
                    </g>

                    {/* Right destination node */}
                    {nodeIn > 0.01 && (
                      <rect
                        x={dstX}
                        y={b.dTop + (b.h * (1 - nodeIn)) / 2}
                        width={nodeW}
                        height={Math.max(0, b.h * nodeIn)}
                        rx={Math.min(theme.radius.small, 8)}
                        fill={b.color}
                        style={glowy && b.highlight ? {filter: `drop-shadow(0 0 12px ${c.accent})`} : undefined}
                      />
                    )}
                  </g>
                );
              })}
            </svg>

            {/* Left source node label */}
            <div
              style={{
                position: 'absolute',
                left: 48,
                top: cardH / 2,
                width: srcX - 78,
                transform: `translateY(-50%) translateX(${(1 - clamp01(srcIn)) * -18}px)`,
                opacity: clamp01(srcIn),
                textAlign: 'right',
              }}
            >
              <div style={font(theme, 'label', {fontSize: 18, color: c.textMuted, marginBottom: 8})}>
                {sourceLabel}
              </div>
              <div
                style={font(theme, 'display', {
                  fontSize: 58,
                  lineHeight: 1,
                  color: c.text,
                  fontVariantNumeric: 'tabular-nums',
                })}
              >
                {prefix}
                {Math.round(total * srcNumP).toLocaleString('en-US')}
                {suffix}
              </div>
              <div style={font(theme, 'body', {fontSize: 20, color: c.textDim, marginTop: 8})}>
                100% total inflow
              </div>
            </div>

            {/* Right destination node labels */}
            {bands.map((b) => {
              const lblAt = ts(1.18 + b.idx * 0.24);
              const lblIn = ramp(t, lblAt, ts(0.38), easeOut);
              const valP = ramp(t, lblAt, ts(0.45), easeOut);
              const cy = (b.dTop + b.dBot) / 2;

              return (
                <div
                  key={`dst-lbl-${b.idx}`}
                  style={{
                    position: 'absolute',
                    left: dstX + nodeW + 28,
                    top: cy,
                    width: cardW - (dstX + nodeW + 76),
                    transform: `translateY(-50%) translateX(${(1 - lblIn) * 18}px)`,
                    opacity: lblIn,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 16,
                  }}
                >
                  <div style={{display: 'flex', alignItems: 'center', gap: 12, minWidth: 0}}>
                    <span
                      style={font(theme, 'body', {
                        fontSize: 28,
                        fontWeight: b.highlight ? 800 : 600,
                        color: b.highlight ? c.accent : c.text,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      })}
                    >
                      {b.label}
                    </span>
                  </div>

                  <div style={{display: 'flex', alignItems: 'center', gap: 14, flexShrink: 0}}>
                    <span
                      style={font(theme, 'display', {
                        fontSize: 32,
                        color: b.highlight ? c.accent : c.text,
                        fontVariantNumeric: 'tabular-nums',
                      })}
                    >
                      {prefix}
                      {Math.round(b.value * valP).toLocaleString('en-US')}
                      {suffix}
                    </span>
                    <span
                      style={font(theme, 'label', {
                        fontSize: 16,
                        padding: '6px 12px',
                        borderRadius: theme.radius.pill,
                        background: b.highlight ? c.accent : c.surface2,
                        color: b.highlight ? c.onAccent : c.textMuted,
                        border: b.highlight ? 'none' : `${theme.hairline}px solid ${c.line}`,
                        fontVariantNumeric: 'tabular-nums',
                        minWidth: 58,
                        textAlign: 'center',
                      })}
                    >
                      {b.pct}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <SankeyFlow
      theme={theme}
      eyebrow="REVENUE ALLOCATION"
      title="Where Every $100 Goes"
      sourceLabel="Gross Revenue"
      prefix="$"
      suffix=""
      targets={DEFAULT_TARGETS}
    />
  );
}
