import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeInOut, easeIn, clamp01, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';

export const meta = {
  slug: 'rank-table',
  name: 'Rank Table',
  category: 'Data',
  kind: 'scene',
  purpose: 'A ranked list scrolls up past the viewer, then settles on one row (yours) which turns accent and gets its rank badge. It shows where a number sits among known comparables without a full chart.',
  whenToUse: 'When you say where something ranks: "that puts you at number 12 in the category", "this store out-earns most of the top 20". Use right after the number is said.',
  avoid: 'Lists under 6 rows (no scroll, use a roster or bars), or more than one row to highlight. Long names: keep labels under ~28 characters.',
  durationInFrames: 180,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'rows', type: '{label: string, value: number | string}[]', default: '[]', description: 'Rows in rank order (first = rank 1). Number values are formatted with prefix/suffix/decimals; strings show as-is.'},
    {name: 'highlightIndex', type: 'number', default: '0', description: 'Row that lands and turns accent (0-based).'},
    {name: 'title', type: 'string', default: "''", description: 'Optional heading above the table (1-3 words).'},
    {name: 'unitLabel', type: 'string', default: "''", description: 'Small unit caption above the value column, e.g. "Monthly revenue".'},
    {name: 'startIndex', type: 'number', default: '0', description: 'Row the scroll starts centred on. The scroll travels from here to the highlighted row.'},
    {name: 'visibleRows', type: 'number', default: '7', description: 'Rows in view when settled (odd numbers centre the key row).'},
    {name: 'scrollDur', type: 'number', default: '3', description: 'Seconds the scroll takes.'},
    {name: 'showRank', type: 'boolean', default: 'true', description: 'Rank numbers in a left column; the key row gets an accent badge.'},
    {name: 'prefix', type: 'string', default: "''", description: 'e.g. "$".'},
    {name: 'suffix', type: 'string', default: "''", description: 'e.g. "K", "%".'},
    {name: 'decimals', type: 'number', default: '0', description: 'Decimal places for number values.'},
  ],
  sources: [{creator: 'PolyMatter', videoId: 't9PF8V132Y4', t: '1:42', seconds: 102, note: 'GDP ranking list scrolls up over a blurred map; the company row turns gold as it passes centre and the list settles with 3 rows above and below; unit caption top-right.'}],
};

const fmt = (v, decimals) => (typeof v === 'number'
  ? v.toLocaleString('en-US', {minimumFractionDigits: decimals, maximumFractionDigits: decimals})
  : v);

export default function RankTable({
  theme: th = 'studio', rows = [], highlightIndex = 0, title = '', unitLabel = '', startIndex = 0,
  visibleRows = 7, scrollDur = 3, showRank = true, prefix = '', suffix = '', decimals = 0,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const s = useTimeScale(6);
  const glowy = theme.glow(c.accent) !== 'none';
  const n = rows.length;
  const hi = Math.max(0, Math.min(n - 1, highlightIndex));

  // Geometry (1920x1080). Table sits centre-left; the lower-right corner stays clear.
  const vis = Math.max(3, visibleRows);
  const half = Math.floor(vis / 2);
  const rowH = Math.min(94, 600 / vis);
  const tableL = 380, tableR = 1420, tableW = tableR - tableL;
  const head = title ? 1 : 0;
  const centreY = 572 + (head ? 14 : -30) - (vis % 2 ? 0 : rowH / 2);
  const fs = Math.min(46, rowH * 0.52);

  // Scroll from startIndex to the key row; keep the settled window full when possible.
  const lo = n >= vis ? half : 0;
  const hiC = n >= vis ? n - 1 - half : n - 1;
  const clampC = (x) => Math.max(lo, Math.min(hiC, x));
  const p0 = clampC(startIndex);
  const p1 = clampC(hi);

  // Timeline (design seconds, compressed for short Sequences).
  const bgIn = ramp(t, 0, s(0.35));
  const headIn = ramp(t, s(0.1), s(0.5));
  const listIn = ramp(t, s(0.2), s(0.5));
  const scrollAt = s(0.45);
  const sd = s(Math.max(0.5, scrollDur));
  const u = ramp(t, scrollAt, sd, (x) => {
    // Gentle start, long settle (most of the travel early, ease-out tail).
    const e = easeInOut(x);
    const o = 1 - Math.pow(1 - clamp01(x), 4);
    return e * 0.35 + o * 0.65;
  });
  const p = p0 + (p1 - p0) * u;
  const landAt = scrollAt + sd * 0.86;
  const land = ramp(t, landAt, s(0.35));
  const badge = springAt(t, landAt + s(0.1), {damping: 11, stiffness: 190, fps});
  const lift = springAt(t, landAt, {damping: 12, stiffness: 170, fps});
  const keyScale = 1 + 0.025 * lift;
  const exit = ramp(t, dur - 0.45, 0.42, easeIn);

  const rowY = (i) => centreY + (i - p) * rowH;
  const fadeR = half + 0.15;

  return (
    <AbsoluteFill style={{opacity: bgIn * (1 - exit), filter: exit > 0 ? `blur(${exit * 8}px)` : 'none'}}>
      <SceneBackground theme={theme} />

      {title && (
        <div style={font(theme, 'display', {
          position: 'absolute', left: tableL, top: 92, width: tableW, fontSize: 66, lineHeight: 1.05, color: c.text,
          opacity: headIn, transform: `translateY(${(1 - headIn) * 16}px)`, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
        })}>{title}</div>
      )}

      {unitLabel && (
        <div style={font(theme, 'label', {
          position: 'absolute', right: 1920 - tableR + 28, top: centreY - (half + 1.05) * rowH - 6, fontSize: 22, color: c.textMuted,
          opacity: headIn, whiteSpace: 'nowrap',
        })}>{unitLabel}</div>
      )}

      {/* Settled highlight band behind the key row. */}
      <div style={{
        position: 'absolute', left: tableL, top: rowY(hi) - rowH / 2 + 4, width: tableW, height: rowH - 8,
        borderRadius: theme.radius.small, overflow: 'hidden', opacity: land,
        transform: `scale(${(0.97 + 0.03 * land) * keyScale}, ${keyScale})`, transformOrigin: 'center center',
        border: `${Math.max(1, theme.hairline)}px solid ${c.accent}`,
        boxShadow: glowy ? `0 0 26px ${c.accent}66` : 'none',
      }}>
        <div style={{position: 'absolute', inset: 0, background: c.accent, opacity: 0.14}} />
        <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: 6, background: c.accent}} />
      </div>

      {rows.map((r, i) => {
        const y = rowY(i);
        const d = Math.abs(y - centreY) / rowH;
        if (d > half + 1.6) return null;
        const vis01 = clamp01(1 - (d - fadeR + 0.6) / 1.1);
        const isKey = i === hi;
        // Key row warms to accent as it nears the centre band.
        const warm = isKey ? Math.max(land, clamp01(1 - Math.abs(i - p) / 1.4) * 0.85) : 0;
        const dimOthers = 1 - land * 0.35;
        const txtStyle = {whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'};
        const rank = String(i + 1);
        return (
          <div key={i} style={{
            position: 'absolute', left: tableL, top: y - rowH / 2, width: tableW, height: rowH,
            opacity: listIn * vis01 * (isKey ? 1 : dimOthers),
            filter: vis01 < 0.85 ? `blur(${(1 - vis01) * 3}px)` : 'none',
            display: 'flex', alignItems: 'center', padding: '0 30px', gap: 26,
            transform: isKey ? `scale(${keyScale})` : 'none', transformOrigin: 'center center',
          }}>
            {showRank && (
              <div style={{width: 96, flex: 'none', position: 'relative', height: rowH * 0.62, display: 'flex', alignItems: 'center'}}>
                <div style={font(theme, 'label', {fontSize: fs * 0.62, color: c.textDim, letterSpacing: '0.04em', opacity: isKey ? 1 - land : 1, fontVariantNumeric: 'tabular-nums'})}>{rank.padStart(2, '0')}</div>
                {isKey && (
                  <div style={font(theme, 'label', {
                    position: 'absolute', left: 0, top: '50%', height: rowH * 0.6, minWidth: rowH * 0.6, padding: '0 12px',
                    transform: `translateY(-50%) scale(${Math.max(0, badge)})`, transformOrigin: 'left center',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: c.accent, color: c.onAccent, borderRadius: theme.radius.pill > 10 ? rowH : theme.radius.pill,
                    fontSize: fs * 0.62, letterSpacing: '0.02em', textTransform: 'none',
                    boxShadow: glowy ? `0 0 18px ${c.accent}` : 'none',
                  })}>#{rank}</div>
                )}
              </div>
            )}
            <div style={{flex: 1, minWidth: 0, position: 'relative', height: '100%', display: 'flex', alignItems: 'center'}}>
              <div style={font(theme, 'body', {fontSize: fs, fontWeight: 700, color: c.text, opacity: 1 - warm, ...txtStyle, maxWidth: '100%'})}>{r.label}</div>
              {isKey && (
                <div style={font(theme, 'body', {position: 'absolute', left: 0, right: 0, fontSize: fs, fontWeight: 700, color: c.accent, opacity: warm, textShadow: glowy ? `0 0 14px ${c.accent}` : 'none', ...txtStyle})}>{r.label}</div>
              )}
            </div>
            <div style={{flex: 'none', position: 'relative', textAlign: 'right'}}>
              <div style={font(theme, 'display', {fontSize: fs * 1.02, color: c.text, opacity: 1 - warm, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap'})}>{prefix}{fmt(r.value, decimals)}{suffix}</div>
              {isKey && (
                <div style={font(theme, 'display', {position: 'absolute', right: 0, top: 0, fontSize: fs * 1.02, color: c.accent, opacity: warm, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', textShadow: glowy ? `0 0 14px ${c.accent}` : 'none'})}>{prefix}{fmt(r.value, decimals)}{suffix}</div>
              )}
            </div>
          </div>
        );
      })}

      {/* Hairlines framing the settled window. */}
      {[-1, 1].map((k) => (
        <div key={k} style={{
          position: 'absolute', left: tableL, width: tableW, height: Math.max(1, theme.hairline),
          top: centreY + k * (half + 0.5) * rowH, background: c.line, opacity: headIn * 0.8,
        }} />
      ))}
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <RankTable
      theme={theme}
      title="Category leaderboard"
      unitLabel="Monthly revenue"
      prefix="$"
      suffix="K"
      highlightIndex={11}
      rows={[
        {label: 'Barkline Supply', value: 2410},
        {label: 'Tailwind Pets', value: 1985},
        {label: 'Kibble Lab', value: 1720},
        {label: 'Whisker & Bone', value: 1460},
        {label: 'Furrow Goods', value: 1210},
        {label: 'Snoutly', value: 1045},
        {label: 'Hound House', value: 930},
        {label: 'Petal Paws', value: 812},
        {label: 'Good Boy Goods', value: 690},
        {label: 'Mews Market', value: 575},
        {label: 'Fetch Theory', value: 498},
        {label: 'Your store', value: 441},
        {label: 'Purr Pantry', value: 402},
        {label: 'Leash Lane', value: 366},
        {label: 'Nibble & Co', value: 318},
        {label: 'Paw Print Pantry', value: 287},
      ]}
    />
  );
}
