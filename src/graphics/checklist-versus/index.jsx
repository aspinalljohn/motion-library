import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOutExpo, easeIn, clamp01, lerp, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';

export const meta = {
  slug: 'checklist-versus',
  name: 'Checklist Versus',
  category: 'Cards & proof',
  kind: 'scene',
  purpose: 'Two-column Old Way vs. New Way comparison card where negative X marks on the left and positive checkmarks on the right tick down in crisp alternating beats, finishing with an accent border on the winning column.',
  whenToUse: 'When contrasting a legacy manual process against a new automated workflow point by point ("here is what we used to do versus what runs now").',
  avoid: 'More than 5 rows or long sentences per row; keep each line scannable in under a second.',
  durationInFrames: 180,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'title', type: 'string', default: "''", description: 'Optional headline above the two columns.'},
    {name: 'leftTitle', type: 'string', default: "'Old Way'", description: 'Header for the left column.'},
    {name: 'rightTitle', type: 'string', default: "'New Way'", description: 'Header for the right column.'},
    {name: 'leftBadge', type: 'string', default: "''", description: 'Optional short label chip on the left header.'},
    {name: 'rightBadge', type: 'string', default: "''", description: 'Optional short label chip on the right header.'},
    {name: 'rows', type: 'Array<{left, right}>', default: '[]', description: '4 to 5 paired comparison items.'},
    {name: 'winner', type: "'right' | 'left'", default: "'right'", description: 'Column highlighted with the final accent border.'},
  ],
  sources: [
    {creator: 'Documentary reference', videoId: 'round3-documentary', t: '0:00', seconds: 0, note: 'Two-column Old Way vs. New Way comparison with alternating X and checkmark beats and a final accent border on the winning column.'},
  ],
};

function Mark({kind, size = 22, color}) {
  const p = {fill: 'none', stroke: color, strokeWidth: 2.8, strokeLinecap: 'round', strokeLinejoin: 'round'};
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{display: 'block', flex: 'none'}}>
      {kind === 'check'
        ? <path d="M5 12.5l4.5 4.5L19 7" {...p} />
        : <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" {...p} />}
    </svg>
  );
}

export default function ChecklistVersus({
  theme: th = 'studio',
  title = '',
  leftTitle = 'Old Way',
  rightTitle = 'New Way',
  leftBadge = '',
  rightBadge = '',
  rows = [],
  winner = 'right',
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

  const rowList = (rows || []).slice(0, 5);
  const titleIn = ramp(t, ts(0.05), ts(0.4), easeOutExpo);
  const leftCardIn = springAt(t, ts(0.12), {damping: 20, stiffness: 130, fps});
  const rightCardIn = springAt(t, ts(0.22), {damping: 20, stiffness: 130, fps});
  const vsIn = springAt(t, ts(0.32), {damping: 16, stiffness: 160, fps});

  const rowStart = ts(0.68);
  const rowStride = rowList.length > 4 ? ts(0.68) : ts(0.8);
  const altDelay = ts(0.32);
  const allRowsDone = rowStart + Math.max(0, rowList.length - 1) * rowStride + altDelay + ts(0.38);
  const winGlow = ramp(t, allRowsDone, ts(0.55), easeOutExpo);
  const out = ramp(t, dur - 0.4, 0.4, easeIn);

  const colW = 730;
  const colGap = 56;
  const totalW = colW * 2 + colGap;
  const startX = (1920 - totalW) / 2;
  const colY = title ? 228 : 148;
  const rowFs = rowList.length > 4 ? 27 : 30;

  const renderColumn = (side) => {
    const isRight = side === 'right';
    const isWinner = winner === side;
    const cardIn = isRight ? rightCardIn : leftCardIn;
    const colTitle = isRight ? rightTitle : leftTitle;
    const colBadge = isRight ? rightBadge : leftBadge;
    const markKind = isRight ? 'check' : 'x';
    const markColor = isRight ? c.positive : c.negative;

    const borderColor = isWinner && winGlow > 0.05 ? c.accent : c.line;
    const borderWidth = isWinner && winGlow > 0.05 ? (flat ? 2 : 2.5) : theme.hairline;
    const colOpacity = isWinner ? 1 : lerp(1, 0.72, winGlow);
    const colScale = lerp(0.96, 1, clamp01(cardIn)) * (isWinner ? lerp(1, 1.014, winGlow) : 1);

    return (
      <div style={{
        width: colW,
        opacity: clamp01(cardIn * 2) * colOpacity,
        transform: `translateY(${(1 - cardIn) * 40}px) scale(${colScale})`,
        transformOrigin: 'center center',
        position: 'relative',
      }}>
        {!flat && isWinner && winGlow > 0.01 && (
          <div style={{
            position: 'absolute', inset: -3, borderRadius: theme.radius.card + 3,
            background: c.accent, filter: 'blur(26px)', opacity: winGlow * 0.28,
            pointerEvents: 'none',
          }} />
        )}
        <div style={{
          position: 'relative',
          borderRadius: theme.radius.card,
          background: `linear-gradient(${c.surface}, ${c.surface}), ${c.bg}`,
          border: `${borderWidth}px solid ${borderColor}`,
          boxShadow: theme.shadow,
          padding: '38px 42px 42px',
          display: 'flex', flexDirection: 'column', gap: 24,
        }}>
          {/* Column header */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16,
            paddingBottom: 22, borderBottom: `${theme.hairline}px solid ${c.line}`,
          }}>
            <div style={font(theme, 'display', {
              fontSize: 44, lineHeight: 1.05, color: isWinner ? c.text : c.textMuted,
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
            })}>
              {colTitle}
            </div>
            {colBadge && (
              <div style={{
                padding: '7px 16px', borderRadius: theme.radius.pill,
                background: isWinner && winGlow > 0.2 ? c.accent : c.surface2,
                color: isWinner && winGlow > 0.2 ? c.onAccent : c.textMuted,
                border: `${theme.hairline}px solid ${isWinner && winGlow > 0.2 ? c.accent : c.line}`,
                ...font(theme, 'label', {fontSize: 15, whiteSpace: 'nowrap'}),
              }}>
                {colBadge}
              </div>
            )}
          </div>

          {/* Rows */}
          <div style={{display: 'flex', flexDirection: 'column', gap: rowList.length > 4 ? 18 : 24}}>
            {rowList.map((row, i) => {
              const beatAt = rowStart + i * rowStride + (isRight ? altDelay : 0);
              const pop = springAt(t, beatAt, {damping: 16, stiffness: 180, fps});
              const fade = ramp(t, beatAt, ts(0.24), easeOutExpo);
              const text = isRight ? row.right : row.left;

              return (
                <div
                  key={i}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 18,
                    padding: '16px 20px',
                    borderRadius: theme.radius.small,
                    background: c.surface2,
                    border: `${theme.hairline}px solid ${c.line}`,
                    opacity: fade,
                    transform: `translateX(${(1 - fade) * (isRight ? 20 : -20)}px)`,
                  }}
                >
                  <div style={{
                    width: 42, height: 42, borderRadius: theme.radius.pill, flex: 'none',
                    background: c.bg,
                    border: `${theme.hairline * 1.5}px solid ${markColor}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transform: `scale(${lerp(0.5, 1, pop)})`,
                  }}>
                    <Mark kind={markKind} size={22} color={markColor} />
                  </div>
                  <div style={font(theme, 'body', {
                    fontSize: rowFs, lineHeight: 1.25,
                    color: isWinner ? c.text : c.textMuted,
                    fontWeight: isWinner ? 600 : 500,
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                  })}>
                    {text}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  return (
    <AbsoluteFill style={{backgroundColor: c.bg, overflow: 'hidden'}}>
      <SceneBackground theme={theme} />
      <AbsoluteFill style={{opacity: 1 - out, transform: `translateY(${out * 16 * u}px)`}}>
        <div style={{
          position: 'absolute', left: (W - 1920 * u) / 2, top: (H - 1080 * u) / 2,
          width: 1920, height: 1080, transform: `scale(${u})`, transformOrigin: '0 0',
        }}>
          {/* Optional title */}
          {title && (
            <div style={{
              position: 'absolute', left: startX, top: 88, width: totalW, textAlign: 'center',
              opacity: titleIn, transform: `translateY(${(1 - titleIn) * 18}px)`,
            }}>
              <div style={font(theme, 'display', {
                fontSize: 72, lineHeight: 1.05, color: c.text,
                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
              })}>
                {title}
              </div>
            </div>
          )}

          {/* Two columns */}
          <div style={{
            position: 'absolute', left: startX, top: colY, width: totalW,
            display: 'flex', alignItems: 'stretch', gap: colGap,
          }}>
            {renderColumn('left')}
            {renderColumn('right')}
          </div>

          {/* Center VS badge */}
          <div style={{
            position: 'absolute', left: 960, top: colY + 56,
            transform: `translate(-50%, -50%) scale(${lerp(0.6, 1, vsIn)})`,
            opacity: clamp01(vsIn * 2),
            width: 64, height: 64, borderRadius: theme.radius.pill,
            background: c.bg, border: `${theme.hairline * 1.5}px solid ${c.line}`,
            boxShadow: theme.shadow,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            ...font(theme, 'label', {fontSize: 18, color: c.textMuted}),
          }}>
            VS
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <ChecklistVersus
      theme={theme}
      title="Weekly reporting workflow"
      leftTitle="Old Way"
      leftBadge="Manual"
      rightTitle="New Way"
      rightBadge="Automated"
      rows={[
        {left: 'Export CSVs from four tabs', right: 'Scheduled nightly pull'},
        {left: 'Copy rows into slide deck', right: 'Template fills from JSON'},
        {left: 'Spot-check outliers by eye', right: 'Threshold flags anomalies'},
        {left: '3.5 hours every Monday', right: '4 minutes to review & send'},
      ]}
    />
  );
}
