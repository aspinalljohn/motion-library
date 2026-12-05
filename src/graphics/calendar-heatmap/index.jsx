import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {
  useT, useDur, useFps, ramp, springAt, easeOut, easeOutExpo, easeIn, lerp, clamp01, prng, useTimeScale,
} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';

export const meta = {
  slug: 'calendar-heatmap',
  name: 'Calendar Heatmap',
  category: 'Data',
  kind: 'scene',
  purpose: 'GitHub-style multi-week activity heatmap grid that populates column by column across 4 theme-derived intensity levels, paired with month labels, legend bar, and count-up streak/total KPIs.',
  whenToUse: 'When illustrating daily publishing consistency, automation runs, sales cadence, or a compounding habit streak over several months.',
  avoid: 'Exact numeric precision per day (use a line or bar chart instead), or windows shorter than 8 weeks.',
  durationInFrames: 150,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'eyebrow', type: 'string', default: "'SHIPPING CADENCE'", description: 'Small uppercase label above the title.'},
    {name: 'title', type: 'string', default: "'140-Day Output Streak'", description: 'Main heading top-left.'},
    {name: 'weeks', type: 'number', default: '20', description: 'Number of week columns (12 to 24).'},
    {name: 'months', type: 'string[]', default: "['Aug', 'Sep', 'Oct', 'Nov', 'Dec']", description: 'Month labels spaced evenly across the top of the grid.'},
    {name: 'seed', type: 'number', default: '42', description: 'Deterministic seed used when values are not supplied.'},
    {name: 'values', type: 'number[] | null', default: 'null', description: 'Optional flat array of intensity levels (0..4) of length weeks * 7.'},
    {name: 'streakLabel', type: 'string', default: "'CURRENT STREAK'", description: 'Label under the primary streak KPI.'},
    {name: 'totalLabel', type: 'string', default: "'ACTIVE DAYS'", description: 'Label under the secondary total KPI.'},
  ],
  sources: [
    {
      creator: 'Motion Library',
      videoId: 'round3-data-viz',
      t: '0:00',
      seconds: 0,
      note: 'Column-by-column 20-week activity heatmap with 4 intensity levels, legend, and count-up streak KPIs.',
    },
  ],
};

function generateGrid(weeks, seed) {
  const rand = prng(seed);
  const total = weeks * 7;
  const arr = [];
  for (let i = 0; i < total; i++) {
    const col = Math.floor(i / 7);
    const progress = col / Math.max(1, weeks - 1);
    const r = rand();
    // Ramp up consistency toward the final 5 weeks for a clear streak story.
    if (col >= weeks - 5) {
      arr.push(r < 0.12 ? 1 : r < 0.42 ? 2 : r < 0.74 ? 3 : 4);
    } else {
      const bias = progress * 0.25;
      if (r + bias < 0.26) arr.push(0);
      else if (r + bias < 0.48) arr.push(1);
      else if (r + bias < 0.72) arr.push(2);
      else if (r + bias < 0.9) arr.push(3);
      else arr.push(4);
    }
  }
  return arr;
}

const LEVEL_OPACITY = [0, 0.24, 0.48, 0.74, 1];
const DAY_LABELS = ['Mon', '', 'Wed', '', 'Fri', '', 'Sun'];

export default function CalendarHeatmap({
  theme: th = 'studio',
  eyebrow = 'SHIPPING CADENCE',
  title = '140-Day Output Streak',
  weeks = 20,
  months = ['Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  seed = 42,
  values = null,
  streakLabel = 'CURRENT STREAK',
  totalLabel = 'ACTIVE DAYS',
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const ts = useTimeScale(5);
  const {width: W, height: H} = useVideoConfig();
  const u = Math.min(W / 1920, H / 1080);

  const glowy = theme.glow(c.accent) !== 'none';
  const cols = Math.max(12, Math.min(24, Math.round(weeks)));
  const cells = values && values.length >= cols * 7 ? values : generateGrid(cols, seed);

  // Derive real KPIs from the grid.
  let activeDays = 0;
  let currentStreak = 0;
  for (let i = 0; i < cols * 7; i++) {
    if (cells[i] > 0) activeDays++;
  }
  for (let i = cols * 7 - 1; i >= 0; i--) {
    if (cells[i] > 0) currentStreak++;
    else break;
  }

  // Layout (1920x1080 design space).
  const cardX = 110;
  const cardY = 250;
  const cardW = 1700;
  const cardH = 710;

  const gridLeft = 140;
  const gridRight = 76;
  const gridTop = 104;
  const gap = 12;
  const availW = cardW - gridLeft - gridRight;
  const cellSize = Math.min(62, Math.floor((availW - gap * (cols - 1)) / cols));
  const actualGridW = cols * cellSize + (cols - 1) * gap;
  const actualGridH = 7 * cellSize + 6 * gap;
  const cellR = theme.radius.small === 0 ? 0 : Math.min(10, Math.round(cellSize * 0.2));

  // Timeline.
  const headIn = ramp(t, 0, ts(0.4), easeOutExpo);
  const cardIn = ramp(t, ts(0.08), ts(0.4), easeOut);
  const waveStart = ts(0.28);
  const colStep = ts(2.4) / cols;
  const kpiP = ramp(t, waveStart, ts(2.5), easeOut);
  const legendIn = ramp(t, ts(2.1), ts(0.45), easeOut);
  const exit = ramp(t, dur - 0.35, 0.35, easeIn);

  const monthList = (months && months.length ? months : ['Aug', 'Sep', 'Oct', 'Nov', 'Dec']).slice(0, 6);

  return (
    <AbsoluteFill style={{backgroundColor: c.bg, overflow: 'hidden'}}>
      <SceneBackground theme={theme} />
      <AbsoluteFill style={{opacity: 1 - exit, transform: `translateY(${exit * 14 * u}px)`}}>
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
          {/* Header + KPI strip */}
          <div
            style={{
              position: 'absolute',
              left: cardX,
              top: 72,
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
                  maxWidth: 1040,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                })}
              >
                {title}
              </div>
            </div>

            {/* KPI Counters */}
            <div style={{display: 'flex', gap: 22}}>
              <div
                style={{
                  padding: '16px 28px',
                  borderRadius: theme.radius.small,
                  background: c.surface,
                  border: `${theme.hairline}px solid ${c.accent}`,
                  boxShadow: glowy ? theme.glow(c.accent) : theme.shadow,
                  minWidth: 230,
                }}
              >
                <div style={font(theme, 'label', {fontSize: 15, color: c.textMuted, marginBottom: 6})}>
                  {streakLabel}
                </div>
                <div
                  style={font(theme, 'display', {
                    fontSize: 48,
                    lineHeight: 1,
                    color: c.accent,
                    fontVariantNumeric: 'tabular-nums',
                  })}
                >
                  {Math.round(currentStreak * kpiP)}d
                </div>
              </div>

              <div
                style={{
                  padding: '16px 28px',
                  borderRadius: theme.radius.small,
                  background: c.surface,
                  border: `${theme.hairline}px solid ${c.line}`,
                  boxShadow: theme.shadow,
                  minWidth: 230,
                }}
              >
                <div style={font(theme, 'label', {fontSize: 15, color: c.textMuted, marginBottom: 6})}>
                  {totalLabel}
                </div>
                <div
                  style={font(theme, 'display', {
                    fontSize: 48,
                    lineHeight: 1,
                    color: c.text,
                    fontVariantNumeric: 'tabular-nums',
                  })}
                >
                  {Math.round(activeDays * kpiP)}
                  <span style={{fontSize: 24, color: c.textDim, marginLeft: 4}}>/{cols * 7}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Heatmap Card */}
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
            {/* Month labels along top */}
            {monthList.map((m, i) => {
              const colIdx = Math.round((i / monthList.length) * cols);
              const x = gridLeft + colIdx * (cellSize + gap);
              const mIn = ramp(t, waveStart + colIdx * colStep, ts(0.3), easeOut);
              return (
                <div
                  key={`month-${i}`}
                  style={font(theme, 'label', {
                    position: 'absolute',
                    left: x,
                    top: 52,
                    fontSize: 20,
                    color: c.textMuted,
                    opacity: mIn,
                    transform: `translateY(${(1 - mIn) * 8}px)`,
                  })}
                >
                  {m}
                </div>
              );
            })}

            {/* Day labels along left */}
            {DAY_LABELS.map((lbl, row) => {
              if (!lbl) return null;
              const y = gridTop + row * (cellSize + gap) + cellSize / 2;
              return (
                <div
                  key={`day-${row}`}
                  style={font(theme, 'label', {
                    position: 'absolute',
                    left: 44,
                    top: y,
                    width: 74,
                    textAlign: 'right',
                    transform: 'translateY(-50%)',
                    fontSize: 17,
                    color: c.textDim,
                    opacity: cardIn,
                  })}
                >
                  {lbl}
                </div>
              );
            })}

            {/* Activity Grid */}
            <div
              style={{
                position: 'absolute',
                left: gridLeft,
                top: gridTop,
                width: actualGridW,
                height: actualGridH,
              }}
            >
              {Array.from({length: cols}).map((_, col) =>
                Array.from({length: 7}).map((__, row) => {
                  const idx = col * 7 + row;
                  const level = Math.max(0, Math.min(4, Math.round(cells[idx] || 0)));
                  const at = waveStart + col * colStep + row * ts(0.022);
                  const pop = clamp01(springAt(t, at, {damping: 16, stiffness: 210, fps}));
                  const x = col * (cellSize + gap);
                  const y = row * (cellSize + gap);
                  const op = LEVEL_OPACITY[level];

                  return (
                    <div
                      key={`${col}-${row}`}
                      style={{
                        position: 'absolute',
                        left: x,
                        top: y,
                        width: cellSize,
                        height: cellSize,
                        borderRadius: cellR,
                        background: c.surface2,
                        border: `${theme.hairline}px solid ${c.line}`,
                        transform: `scale(${lerp(0.45, 1, pop)})`,
                        opacity: pop,
                        overflow: 'hidden',
                        boxShadow: level === 4 && glowy ? `0 0 12px ${c.accent}` : 'none',
                      }}
                    >
                      {level > 0 && (
                        <div
                          style={{
                            position: 'absolute',
                            inset: 0,
                            background: c.accent,
                            opacity: op,
                          }}
                        />
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer: window summary + Legend bar */}
            <div
              style={{
                position: 'absolute',
                left: gridLeft,
                right: gridRight,
                bottom: 38,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                opacity: legendIn,
              }}
            >
              <div style={font(theme, 'body', {fontSize: 21, color: c.textMuted})}>
                {cols} weeks · {Math.round((activeDays / (cols * 7)) * 100)}% active rate
              </div>

              <div style={{display: 'flex', alignItems: 'center', gap: 10}}>
                <span style={font(theme, 'label', {fontSize: 16, color: c.textDim, marginRight: 6})}>
                  LESS
                </span>
                {[0, 1, 2, 3, 4].map((lvl) => (
                  <div
                    key={lvl}
                    style={{
                      position: 'relative',
                      width: 26,
                      height: 26,
                      borderRadius: theme.radius.small === 0 ? 0 : 5,
                      background: c.surface2,
                      border: `${theme.hairline}px solid ${c.line}`,
                      overflow: 'hidden',
                    }}
                  >
                    {lvl > 0 && (
                      <div style={{position: 'absolute', inset: 0, background: c.accent, opacity: LEVEL_OPACITY[lvl]}} />
                    )}
                  </div>
                ))}
                <span style={font(theme, 'label', {fontSize: 16, color: c.textDim, marginLeft: 6})}>
                  MORE
                </span>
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
    <CalendarHeatmap
      theme={theme}
      eyebrow="SHIPPING CADENCE"
      title="140-Day Output Streak"
      weeks={20}
      months={['Aug', 'Sep', 'Oct', 'Nov', 'Dec']}
      seed={42}
    />
  );
}
