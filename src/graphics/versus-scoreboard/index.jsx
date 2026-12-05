import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, useTimeScale, ramp, springAt, easeOut, easeOutExpo, easeInOut, easeIn} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderLogo} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'versus-scoreboard',
  name: 'Versus Scoreboard',
  category: 'Layouts',
  kind: 'scene',
  purpose: 'A head-to-head between two tools or options. The frame splits into two branded columns, then one criterion at a time drops into the middle and each side gets a tick, a cross or a value. A running tally counts up and the winner is called at the end.',
  whenToUse: 'When you compare two things point by point: "tool A vs tool B", "hire vs automate", "build vs buy". Drop one row per point as you say it, and let the tally land as you give the verdict.',
  avoid: 'More than 6 criteria, three-way comparisons, or criteria longer than about 4 words. Comparisons where you have not tested both sides.',
  durationInFrames: 240,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'left', type: '{name: string, logo?: number | src | ReactNode, color?: string}', default: "{name: 'A'}", description: 'Left contender. logo: a number picks a placeholder logo. color overrides the column wash.'},
    {name: 'right', type: '{name: string, logo?: number | src | ReactNode, color?: string}', default: "{name: 'B'}", description: 'Right contender.'},
    {name: 'rows', type: "{label: string, left: boolean | string, right: boolean | string, win?: 'left' | 'right'}[]", default: '[]', description: 'Criteria in order. true = tick, false = cross, a string shows a value (set win to score it).'},
    {name: 'rowGap', type: 'number', default: '0.75', description: 'Seconds between rows. Match to speech.'},
    {name: 'dimPrevious', type: 'boolean', default: 'true', description: 'Earlier rows step back while the newest one is read.'},
    {name: 'showTally', type: 'boolean', default: 'true', description: 'Running score under each column and a called winner at the end.'},
  ],
  sources: [
    {creator: 'PolyMatter', videoId: 't9PF8V132Y4', t: '12:30', seconds: 750, note: 'Frame splits into charcoal and brand-blue halves with logos on top; centred criteria drop in about 0.8s apart, earlier ones dim, the winner gets an underline. Also 12:34 and 13:02.'},
    {creator: 'Ali Abdaal', videoId: 'vghv2DLGvVg', t: '12:06', seconds: 726, note: 'Mirrored checklist cards: rows tick one by one with a check scale-in on the winning side while the other side stays greyed.'},
  ],
};

const COL = 360; // column centres sit 360px either side of the divider

const Logo = ({item, size}) => {
  if (item == null) return null;
  if (typeof item === 'number') return <PlaceholderLogo index={item} size={size} />;
  return <div style={{width: size, height: size, position: 'relative', overflow: 'hidden'}}><Media src={item} fit="contain" /></div>;
};

function Mark({theme, value, win, k}) {
  const c = theme.colors;
  const round = theme.radius.pill > 10;
  const size = 66;
  const sc = Math.max(0, k);
  if (typeof value === 'string') {
    return (
      <div style={font(theme, 'display', {
        fontSize: 48, lineHeight: 1, whiteSpace: 'nowrap', color: win ? c.positive : c.textMuted,
        transform: `scale(${sc})`, opacity: Math.min(1, sc * 1.5),
      })}>{value}</div>
    );
  }
  return (
    <div style={{
      width: size, height: size, borderRadius: round ? '50%' : 2, transform: `scale(${sc})`,
      background: value ? c.positive : 'transparent', border: value ? 'none' : `3px solid ${c.negative}`,
      display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box',
      boxShadow: value && theme.glow(c.accent) !== 'none' ? `0 0 18px ${c.positive}` : 'none',
    }}>
      <svg width={34} height={34} viewBox="0 0 30 30">
        {value ? (
          <polyline points="6,15.5 12.5,22 24,8.5" fill="none" stroke={c.bg} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <g stroke={c.negative} strokeWidth={4} strokeLinecap="round"><line x1={8} y1={8} x2={22} y2={22} /><line x1={22} y1={8} x2={8} y2={22} /></g>
        )}
      </svg>
    </div>
  );
}

export default function VersusScoreboard({
  theme: th = 'studio', left = {name: 'A'}, right = {name: 'B'}, rows = [], rowGap = 0.75, dimPrevious = true, showTally = true,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const s = useTimeScale(8);
  const glowy = theme.glow(c.accent) !== 'none';
  const list = rows.slice(0, 7);
  const n = Math.max(1, list.length);

  // Timeline.
  const bgIn = ramp(t, 0, s(0.25));
  const panL = ramp(t, s(0.05), s(0.6), easeOutExpo);
  const panR = ramp(t, s(0.12), s(0.6), easeOutExpo);
  const divider = ramp(t, s(0.35), s(0.6), easeInOut);
  const headIn = (side) => ramp(t, s(0.45 + side * 0.08), s(0.45));
  const vsIn = springAt(t, s(0.7), {damping: 12, stiffness: 200, fps});
  const rowsAt = s(1.2);
  const g = s(rowGap);
  const rowAt = (r) => rowsAt + r * g;
  const markAt = (r, side) => rowAt(r) + s(side ? 0.42 : 0.26);
  const verdictAt = rowAt(list.length - 1) + s(0.95);
  const exit = ramp(t, dur - 0.5, 0.45, easeIn);

  // Scores count as each mark lands.
  const scores = [0, 0];
  list.forEach((row, r) => {
    [row.left, row.right].forEach((v, side) => {
      const point = v === true || (typeof v === 'string' && row.win === (side ? 'right' : 'left'));
      if (point && t >= markAt(r, side) + s(0.08)) scores[side] += 1;
    });
  });
  const finals = [0, 0];
  list.forEach((row) => [row.left, row.right].forEach((v, side) => {
    if (v === true || (typeof v === 'string' && row.win === (side ? 'right' : 'left'))) finals[side] += 1;
  }));
  const winner = finals[0] === finals[1] ? -1 : finals[0] > finals[1] ? 0 : 1;
  const verdict = showTally && winner >= 0 ? ramp(t, verdictAt, s(0.5), easeInOut) : 0;

  // Layout.
  const top = 280, bottom = showTally ? 800 : 920;
  const rowH = Math.min(112, (bottom - top) / n);
  const rowY = (r) => top + r * rowH + rowH / 2;
  // One label size for every row, fitted to the longest so nothing truncates.
  const longest = Math.max(1, ...list.map((r) => (r.label || '').length));
  const labelFs = Math.max(24, Math.min(40, rowH * 0.38, (2 * COL - 200) / (longest * 0.6)));
  const sides = [left, right];

  return (
    <AbsoluteFill style={{opacity: bgIn * (1 - exit), filter: exit > 0 ? `blur(${exit * 8}px)` : 'none', overflow: 'hidden'}}>
      <SceneBackground theme={theme} />

      {/* Column washes slide in from each edge */}
      <div style={{position: 'absolute', top: 0, bottom: 0, left: 0, width: 960, transform: `translateX(${(panL - 1) * 960}px)`, background: left.color || c.bg, opacity: left.color ? 0.92 : 0.55}} />
      <div style={{position: 'absolute', top: 0, bottom: 0, left: 960, width: 960, transform: `translateX(${(1 - panR) * 960}px)`, background: right.color || c.surface2, opacity: right.color ? 0.92 : 0.6}} />
      <div style={{position: 'absolute', left: 960 - theme.hairline / 2, top: 0, width: theme.hairline, height: 1080 * divider, background: c.line}} />

      {/* Headers */}
      {sides.map((side, i) => {
        const k = headIn(i);
        const x = 960 + (i ? COL : -COL);
        const lost = verdict * (winner >= 0 && winner !== i ? 1 : 0);
        const won = winner === i ? verdict : 0;
        return (
          <div key={i} style={{position: 'absolute', left: x - 420, width: 840, top: 92, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: k * (1 - lost * 0.5), transform: `translateY(${(1 - k) * -22}px)`}}>
            <div style={{display: 'flex', alignItems: 'center', gap: 20, maxWidth: 560}}>
              <Logo item={side.logo} size={84} />
              <div style={font(theme, 'display', {fontSize: 70, lineHeight: 1.1, color: c.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', textShadow: won > 0.5 && glowy ? theme.glow(c.accent) : 'none'})}>{side.name}</div>
            </div>
            <div style={{marginTop: 16, height: 6, width: 260 * won, background: c.accent, borderRadius: theme.radius.pill > 10 ? 3 : 0, boxShadow: glowy ? `0 0 14px ${c.accent}` : 'none'}} />
          </div>
        );
      })}

      {/* VS badge on the divider */}
      <div style={font(theme, 'label', {
        position: 'absolute', left: 960, top: 134, transform: `translate(-50%,-50%) scale(${Math.max(0, vsIn)})`,
        fontSize: 26, color: c.textMuted, background: c.bg, border: `${theme.hairline}px solid ${c.line}`,
        borderRadius: theme.radius.pill, padding: '12px 18px', letterSpacing: '0.1em',
      })}>VS</div>

      {/* Criteria rows */}
      {list.map((row, r) => {
        const k = ramp(t, rowAt(r), s(0.35), easeOut);
        if (k <= 0) return null;
        const next = r < list.length - 1 ? ramp(t, rowAt(r + 1), s(0.3)) : 0;
        const back = dimPrevious ? next * 0.5 * (1 - verdict) : 0;
        const y = rowY(r);
        return (
          <React.Fragment key={r}>
            <div style={{
              position: 'absolute', left: 960, top: y, transform: `translate(-50%,-50%) translateY(${(1 - k) * 16}px)`, opacity: k * (1 - back),
              maxWidth: 2 * COL - 130, padding: '14px 30px', borderRadius: theme.radius.pill, boxSizing: 'border-box',
              background: c.bg, border: `${theme.hairline}px solid ${c.line}`,
            }}>
              <div style={font(theme, 'body', {fontSize: labelFs, fontWeight: 700, color: c.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', lineHeight: 1.15})}>{row.label}</div>
            </div>
            {[row.left, row.right].map((v, side) => {
              const mk = springAt(t, markAt(r, side), {damping: 11, stiffness: 230, fps});
              const win = typeof v === 'string' && row.win === (side ? 'right' : 'left');
              return (
                <div key={side} style={{position: 'absolute', left: 960 + (side ? COL : -COL), top: y, transform: 'translate(-50%,-50%)', opacity: 1 - back}}>
                  <Mark theme={theme} value={v} win={win} k={mk} />
                </div>
              );
            })}
          </React.Fragment>
        );
      })}

      {/* Tally */}
      {showTally && [0, 1].map((side) => {
        const k = ramp(t, rowsAt - s(0.1), s(0.4));
        const won = winner === side ? verdict : 0;
        const lost = winner >= 0 && winner !== side ? verdict : 0;
        // Small pop each time the score ticks.
        let lastTick = -1;
        list.forEach((row, r) => {
          const v = side ? row.right : row.left;
          if ((v === true || (typeof v === 'string' && row.win === (side ? 'right' : 'left'))) && t >= markAt(r, side) + s(0.08)) lastTick = markAt(r, side) + s(0.08);
        });
        const tick = lastTick >= 0 ? 1 - ramp(t, lastTick, s(0.3)) : 0;
        return (
          <div key={side} style={{position: 'absolute', left: 960 + (side ? COL : -COL), top: 920, transform: `translate(-50%,-50%) scale(${1 + tick * 0.12 + won * 0.08})`, opacity: k * (1 - lost * 0.55), display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
            <div style={font(theme, 'display', {fontSize: 116, lineHeight: 1, fontVariantNumeric: 'tabular-nums', color: won > 0.5 ? c.accent : c.text, textShadow: won > 0.5 && glowy ? theme.glow(c.accent) : theme.shadow !== 'none' ? '0 6px 30px rgba(0,0,0,.35)' : 'none'})}>{scores[side]}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <VersusScoreboard
      theme={theme}
      left={{name: 'Relay', logo: 0}}
      right={{name: 'Orbit', logo: 2}}
      rows={[
        {label: 'Setup in minutes', left: true, right: false},
        {label: 'Self-hosting', left: false, right: true},
        {label: 'Cost at 10k runs', left: '$290', right: '$24', win: 'right'},
        {label: 'AI agent steps', left: true, right: true},
        {label: 'Custom code in workflows', left: false, right: true},
      ]}
    />
  );
}
