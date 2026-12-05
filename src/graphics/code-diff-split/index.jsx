import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOutExpo, easeIn, clamp01, lerp, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';

export const meta = {
  slug: 'code-diff-split',
  name: 'Code Diff Split',
  category: 'Cards & proof',
  kind: 'scene',
  purpose: 'Shows a Git-style red/green code diff with old and new line numbers, a sequential highlight sweep across removed and added lines, and a compact +/- summary badge.',
  whenToUse: 'When showing a before-and-after code change, prompt edit, config tweak, or refactor ("we removed these three lines and replaced them with this").',
  avoid: 'Diffs taller than 12 lines or wider than 72 characters per line: trim to the exact hunk that explains the change.',
  durationInFrames: 180,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'filename', type: 'string', default: "'workflows/router.js'", description: 'File path shown in the diff card header.'},
    {name: 'title', type: 'string', default: "''", description: 'Optional short heading above the diff card (1 to 3 words).'},
    {name: 'lines', type: '{type, oldNum?, newNum?, code}[]', default: '[]', description: 'Diff rows. type: context | remove | add.'},
    {name: 'summary', type: 'string', default: "''", description: 'Optional custom summary text; leave empty to auto-count removed and added lines.'},
  ],
  sources: [
    {creator: 'Motion Library', videoId: 'round3-tech-ui', t: '0:00', seconds: 0, note: 'Git-style red/green diff card with dual line numbers, sequential highlight sweep across removed and added lines, and compact +/- summary badge.'},
  ],
};

const MONO = '"SF Mono", ui-monospace, "JetBrains Mono", Menlo, Monaco, Consolas, monospace';

function FileIcon({size, color}) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{display: 'block', flex: 'none'}}>
      <path d="M6 3h8l4 4v14H6z" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14 3v4h4" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function CodeDiffSplit({
  theme: th = 'studio',
  filename = 'workflows/router.js',
  title = '',
  lines = [],
  summary = '',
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

  const rows = (lines || []).slice(0, 12);
  const removedCount = rows.filter((r) => r.type === 'remove').length;
  const addedCount = rows.filter((r) => r.type === 'add').length;

  // Order changed lines so removals sweep first, then additions
  const removeIndices = rows.map((r, i) => (r.type === 'remove' ? i : -1)).filter((i) => i >= 0);
  const addIndices = rows.map((r, i) => (r.type === 'add' ? i : -1)).filter((i) => i >= 0);
  const removeRank = new Map(removeIndices.map((idx, rank) => [idx, rank]));
  const addRank = new Map(addIndices.map((idx, rank) => [idx, rank]));

  // Timeline
  const titleIn = ramp(t, ts(0.05), ts(0.45), easeOutExpo);
  const cardIn = springAt(t, ts(0.1), {damping: 20, stiffness: 130, fps});
  const remStart = ts(0.75);
  const stepGap = ts(0.22);
  const addStart = remStart + Math.max(1, removeIndices.length) * stepGap + ts(0.3);
  const sweepDone = addStart + Math.max(1, addIndices.length) * stepGap + ts(0.2);
  const badgeIn = springAt(t, Math.min(dur - ts(1.0), sweepDone), {damping: 15, stiffness: 165, fps});
  const out = ramp(t, dur - 0.45, 0.45, easeIn);

  const cardW = 1520;
  const cardX = (1920 - cardW) / 2;
  const cardY = title ? 215 : 138;
  const rowH = rows.length > 10 ? 52 : 58;
  const fontSize = rows.length > 10 ? 23 : 25;

  return (
    <AbsoluteFill style={{backgroundColor: c.bg, overflow: 'hidden'}}>
      <SceneBackground theme={theme} />
      <AbsoluteFill style={{opacity: 1 - out, transform: `translateY(${out * 18 * u}px)`}}>
        <div style={{position: 'absolute', left: (W - 1920 * u) / 2, top: (H - 1080 * u) / 2, width: 1920, height: 1080, transform: `scale(${u})`, transformOrigin: '0 0'}}>
          {title && (
            <div style={{
              position: 'absolute', left: cardX, top: 108, width: cardW,
              display: 'flex', alignItems: 'baseline', justifyContent: 'space-between',
            }}>
              <div style={font(theme, 'display', {
                fontSize: 66, lineHeight: 1, color: c.text,
                opacity: titleIn, transform: `translateY(${(1 - titleIn) * 18}px)`,
                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
              })}>
                {title}
              </div>
            </div>
          )}

          {/* Diff card */}
          <div style={{
            position: 'absolute', left: cardX, top: cardY, width: cardW,
            opacity: clamp01(cardIn * 2),
            transform: `translateY(${(1 - cardIn) * 44}px) scale(${lerp(0.96, 1, cardIn)})`,
            borderRadius: theme.radius.card,
            background: `linear-gradient(${c.surface}, ${c.surface}), ${c.bg}`,
            border: `${theme.hairline}px solid ${c.line}`,
            boxShadow: theme.shadow,
            overflow: 'hidden',
          }}>
            {/* Header bar */}
            <div style={{
              height: 68, padding: '0 28px', display: 'flex', alignItems: 'center', gap: 14,
              background: c.surface2, borderBottom: `${theme.hairline}px solid ${c.line}`,
            }}>
              <FileIcon size={24} color={c.textMuted} />
              <div style={{
                fontFamily: MONO, fontSize: 22, fontWeight: 600, color: c.text,
                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
              }}>
                {filename}
              </div>

              {/* Compact +/- summary badge */}
              <div style={{
                marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 10,
                transform: `scale(${lerp(0.88, 1, clamp01(badgeIn))})`,
                opacity: lerp(0.55, 1, clamp01(badgeIn)),
              }}>
                {summary ? (
                  <div style={{
                    padding: '7px 16px', borderRadius: theme.radius.pill,
                    background: c.bg, border: `${theme.hairline}px solid ${c.line}`,
                    fontFamily: MONO, fontSize: 21, fontWeight: 700, color: c.text,
                  }}>
                    {summary}
                  </div>
                ) : (
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: 14, padding: '7px 18px',
                    borderRadius: theme.radius.pill,
                    background: c.bg, border: `${theme.hairline}px solid ${c.line}`,
                    fontFamily: MONO, fontSize: 21, fontWeight: 700, fontVariantNumeric: 'tabular-nums',
                  }}>
                    <span style={{color: c.negative}}>-{removedCount}</span>
                    <span style={{width: 1, height: 18, background: c.line}} />
                    <span style={{color: c.positive}}>+{addedCount}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Diff lines */}
            <div style={{padding: '14px 0 18px', fontFamily: MONO, fontSize, fontVariantNumeric: 'tabular-nums'}}>
              {rows.map((row, i) => {
                const isRem = row.type === 'remove';
                const isAdd = row.type === 'add';
                const sweepAt = isRem
                  ? remStart + removeRank.get(i) * stepGap
                  : isAdd
                    ? addStart + addRank.get(i) * stepGap
                    : 0;
                const sweep = isRem || isAdd ? ramp(t, sweepAt, ts(0.32), easeOutExpo) : 1;
                const glint = isRem || isAdd ? Math.sin(clamp01((t - sweepAt) / ts(0.36)) * Math.PI) : 0;
                const rowColor = isRem ? c.negative : isAdd ? c.positive : 'transparent';
                const dimRemoved = isRem ? ramp(t, addStart, ts(0.45), easeOutExpo) : 0;
                const codeOpacity = isAdd
                  ? lerp(0.18, 1, sweep)
                  : isRem
                    ? lerp(0.82, 0.55, dimRemoved)
                    : 0.72;

                return (
                  <div key={i} style={{
                    position: 'relative', height: rowH, display: 'flex', alignItems: 'center',
                    overflow: 'hidden',
                  }}>
                    {/* Sweeping tinted background */}
                    {(isRem || isAdd) && (
                      <div style={{
                        position: 'absolute', inset: 0,
                        background: rowColor,
                        opacity: (flat ? 0.12 : 0.15) * sweep,
                        transform: `scaleX(${sweep})`, transformOrigin: 'left center',
                      }} />
                    )}
                    {/* Brief highlight glint on activation */}
                    {glint > 0.01 && (
                      <div style={{
                        position: 'absolute', inset: 0,
                        background: rowColor,
                        opacity: (flat ? 0.12 : 0.18) * glint,
                      }} />
                    )}
                    {/* Left status bar */}
                    <div style={{
                      position: 'absolute', left: 0, top: 0, bottom: 0, width: 5,
                      background: rowColor, opacity: sweep,
                    }} />

                    {/* Old line number */}
                    <div style={{
                      width: 66, paddingRight: 14, textAlign: 'right', flex: 'none',
                      color: c.textDim, fontSize: fontSize - 4, position: 'relative',
                    }}>
                      {row.oldNum ?? ''}
                    </div>
                    {/* New line number */}
                    <div style={{
                      width: 66, paddingRight: 16, textAlign: 'right', flex: 'none',
                      color: c.textDim, fontSize: fontSize - 4,
                      borderRight: `${theme.hairline}px solid ${c.line}`, position: 'relative',
                    }}>
                      {row.newNum ?? ''}
                    </div>

                    {/* +/- sign */}
                    <div style={{
                      width: 46, textAlign: 'center', flex: 'none', fontWeight: 700,
                      color: isRem ? c.negative : isAdd ? c.positive : 'transparent',
                      opacity: sweep, position: 'relative',
                    }}>
                      {isRem ? '−' : isAdd ? '+' : ' '}
                    </div>

                    {/* Code content */}
                    <div style={{
                      flex: 1, paddingRight: 32, position: 'relative',
                      color: isAdd ? c.text : isRem ? c.textMuted : c.textMuted,
                      opacity: codeOpacity,
                      whiteSpace: 'pre', overflow: 'hidden', textOverflow: 'ellipsis',
                      textDecoration: isRem && dimRemoved > 0.5 ? 'line-through' : 'none',
                      textDecorationColor: c.negative,
                    }}>
                      {row.code}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <CodeDiffSplit
      theme={theme}
      title="Safer retry policy"
      filename="workflows/fetch-queue.js"
      lines={[
        {type: 'context', oldNum: 14, newNum: 14, code: 'export async function fetchBatch(endpoint) {'},
        {type: 'remove', oldNum: 15, code: '  const res = await fetch(endpoint);'},
        {type: 'remove', oldNum: 16, code: '  if (!res.ok) throw new Error("Request failed");'},
        {type: 'remove', oldNum: 17, code: '  return res.json();'},
        {type: 'add', newNum: 15, code: '  for (let attempt = 1; attempt <= 3; attempt++) {'},
        {type: 'add', newNum: 16, code: '    const res = await fetchWithTimeout(endpoint, 5000);'},
        {type: 'add', newNum: 17, code: '    if (res.ok) return res.json();'},
        {type: 'add', newNum: 18, code: '    await wait(attempt * 400);'},
        {type: 'add', newNum: 19, code: '  }'},
        {type: 'context', oldNum: 18, newNum: 20, code: '  return {items: [], fallback: true};'},
        {type: 'context', oldNum: 19, newNum: 21, code: '}'},
      ]}
    />
  );
}
