import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, useTimeScale, ramp, springAt, easeOut, easeInOut, easeIn, clamp01, lerp, prng} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';

export const meta = {
  slug: 'fanout-tree',
  name: 'Fan-out Tree',
  category: 'Diagrams',
  kind: 'scene',
  purpose: 'One agent hands a job to a row of worker agents. Lines fan out, the workers pop in, each one\'s status bar fills, and results travel back up as green (done) or red (failed) dots while a counter on the parent ticks up.',
  whenToUse: 'When you explain sub-agents, parallel runs or a swarm: "Claude Code splits the audit across five sub-agents", "each one takes a product". The one-word label names the concept on screen.',
  avoid: 'More than 8 workers, or long worker names (one or two words). Sequential pipelines (use trigger-flow) and real architecture you need drawn exactly.',
  durationInFrames: 180,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'command', type: 'string', default: "''", description: 'Optional task pill feeding the parent, e.g. "/audit-store". Keep it short.'},
    {name: 'workers', type: "{label?: string, status?: 'done' | 'fail' | 'running'}[]", default: '[]', description: 'Child nodes left to right (2-8). done fills green and reports back, fail stops part-way red, running keeps working.'},
    {name: 'label', type: 'string', default: "''", description: 'One-word caption slab under the tree (e.g. "Subagents").'},
    {name: 'showCount', type: 'boolean', default: 'true', description: 'Counter chip on the parent that ticks up as results return.'},
    {name: 'seed', type: 'number', default: '4', description: 'Varies each worker\'s finishing time.'},
  ],
  sources: [{creator: 'Fireship', videoId: 'sPGzM3ktJVE', t: '5:22', seconds: 322, note: 'Command pill feeds a parent robot node; lines fan out to a row of child nodes that pop with overshoot, status bars fill (one red), green and red dots travel the lines, red slab caption names the concept. Variants at 5:26-5:34.'}],
};

// Two-dot "agent" face; blinks on a deterministic schedule.
function Eyes({size, color, t, seed}) {
  const r = prng(seed);
  const period = 2.4 + r() * 1.6, off = r() * 2;
  const ph = ((t + off) % period) / period;
  const blink = ph > 0.94 ? 0.15 : 1;
  const w = size * 0.13, h = size * 0.24 * blink;
  return (
    <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: size * 0.14}}>
      {[0, 1].map((k) => <div key={k} style={{width: w, height: Math.max(2, h), borderRadius: w, background: color}} />)}
    </div>
  );
}

export default function FanoutTree({
  theme: th = 'studio', command = '', workers = [], label = '', showCount = true, seed = 4,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const s = useTimeScale(6);
  const glowy = theme.glow(c.accent) !== 'none';
  const lifted = theme.shadow !== 'none';
  const list = workers.slice(0, 8);
  const n = Math.max(1, list.length);

  // Layout (1920x1080). Tree is centred; the lower-right corner stays clear.
  const rootX = 960, rootY = label ? 230 : 270, R = 132;
  const rowY = label ? 560 : 620;
  const spacing = n > 1 ? Math.min(300, 1440 / (n - 1)) : 0;
  const S = Math.max(84, Math.min(126, spacing * 0.6 || 126));
  const childX = (i) => rootX + (i - (n - 1) / 2) * spacing;
  const barW = S * 1.25, barH = Math.max(12, S * 0.13);
  const barY = rowY + S / 2 + 30;

  // Per-worker timing (deterministic).
  const rnd = prng(seed * 31 + 7);
  const plan = list.map((w, i) => {
    const status = w.status || 'done';
    const fillDur = s(1.1 + rnd() * 1.0);
    const stopAt = status === 'fail' ? 0.48 + rnd() * 0.14 : status === 'running' ? 0.62 + rnd() * 0.12 : 1;
    return {status, fillDur, stopAt};
  });

  // Timeline.
  const bgIn = ramp(t, 0, s(0.35));
  const pillIn = ramp(t, s(0.08), s(0.4));
  const pillLine = ramp(t, s(0.25), s(0.25), easeInOut);
  const rootPop = springAt(t, s(0.2), {damping: 12, stiffness: 190, fps});
  const lineAt = (i) => s(0.55) + i * s(0.06);
  const childAt = (i) => lineAt(i) + s(0.26);
  const fillAt = (i) => childAt(i) + s(0.3);
  const doneAt = (i) => fillAt(i) + plan[i].fillDur * plan[i].stopAt;
  const backDur = s(0.6);
  const labelIn = ramp(t, s(0.45), s(0.4), easeOut);
  const exit = ramp(t, dur - 0.5, 0.45, easeIn);

  const returned = plan.reduce((a, p, i) => a + (p.status !== 'running' && t >= doneAt(i) + backDur ? 1 : 0), 0);
  const okBack = plan.reduce((a, p, i) => a + (p.status === 'done' && t >= doneAt(i) + backDur ? 1 : 0), 0);
  const lastBack = Math.max(0, ...plan.map((p, i) => (p.status === 'running' ? 0 : doneAt(i) + backDur)));
  const allIn = ramp(t, lastBack, s(0.3));
  // Parent nudges each time a result lands.
  const bump = plan.reduce((a, p, i) => {
    if (p.status === 'running') return a;
    const u = (t - (doneAt(i) + backDur)) / s(0.28);
    return Math.max(a, u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0);
  }, 0);
  const countIn = ramp(t, Math.min(...plan.map((_, i) => doneAt(i))) , s(0.3));

  const nodeBox = (x, y, size, border, eyeCol, scale, key, glowCol) => (
    <div key={key} style={{position: 'absolute', left: x, top: y, width: size, height: size, transform: `translate(-50%,-50%) scale(${Math.max(0, scale)})`}}>
      <div style={{position: 'absolute', inset: 0, borderRadius: theme.radius.card, background: c.surface, border: `${Math.max(2.5, theme.hairline * 2.5)}px solid ${border}`,
        boxShadow: glowy && glowCol ? `0 0 22px ${glowCol}, inset 0 0 14px ${glowCol}` : theme.shadow}} />
      <Eyes size={size} color={eyeCol} t={t} seed={key.length * 13 + size} />
    </div>
  );

  const pillW = Math.min(440, 90 + command.length * 22);
  const pillRight = rootX - R / 2 - 70;

  return (
    <AbsoluteFill style={{opacity: bgIn * (1 - exit), transform: `scale(${1 - exit * 0.03})`}}>
      <SceneBackground theme={theme} />

      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        {/* command -> root */}
        {command && (
          <line x1={pillRight} y1={rootY} x2={lerp(pillRight, rootX - R / 2, pillLine)} y2={rootY} stroke={c.textMuted} strokeWidth={3} strokeLinecap="round" />
        )}
        {/* fan-out lines */}
        {list.map((_, i) => {
          const k = ramp(t, lineAt(i), s(0.3), easeInOut);
          if (k <= 0) return null;
          const x0 = rootX, y0 = rootY + R / 2, x1 = childX(i), y1 = rowY - S / 2;
          return <line key={i} x1={x0} y1={y0} x2={lerp(x0, x1, k)} y2={lerp(y0, y1, k)} stroke={c.textMuted} strokeWidth={3} strokeLinecap="round" />;
        })}
      </svg>

      {/* return packets: child -> root, coloured by result */}
      {list.map((_, i) => {
        const p = plan[i];
        if (p.status === 'running') return null;
        const k = ramp(t, doneAt(i), backDur, easeInOut);
        if (k <= 0 || k >= 1) return null;
        const col = p.status === 'fail' ? c.negative : c.positive;
        const x = lerp(childX(i), rootX, k), y = lerp(rowY - S / 2, rootY + R / 2, k);
        return (
          <div key={`p${i}`} style={{position: 'absolute', left: x, top: y, width: 22, height: 22, transform: 'translate(-50%,-50%)', borderRadius: '50%', background: col,
            boxShadow: glowy ? `0 0 14px ${col}` : `0 0 0 6px ${c.bg}`}} />
        );
      })}

      {/* command pill */}
      {command && (
        <div style={font(theme, 'label', {position: 'absolute', left: pillRight - pillW, top: rootY, width: pillW, height: 72, transform: `translate(${(1 - pillIn) * -40}px,-50%)`, opacity: pillIn,
          borderRadius: theme.radius.small, background: c.surface2, border: `${theme.hairline}px solid ${c.line}`, color: c.text, fontSize: 28, letterSpacing: '0.04em', textTransform: 'none',
          display: 'flex', alignItems: 'center', justifyContent: 'center', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', padding: '0 22px', boxSizing: 'border-box'})}>{command}</div>
      )}

      {/* root */}
      {nodeBox(rootX, rootY, R, c.accent, c.accent, rootPop * (1 + bump * 0.07), 'root-node', c.accent)}
      {showCount && (
        <div style={font(theme, 'label', {position: 'absolute', left: rootX + R / 2 + 26, top: rootY, transform: `translate(${(1 - countIn) * -16}px,-50%)`, opacity: countIn,
          fontSize: 40, letterSpacing: '0.02em', textTransform: 'none', color: allIn > 0.5 && okBack === n ? c.positive : c.text, whiteSpace: 'nowrap'})}>
          {okBack}<span style={{color: c.textMuted}}>/{n}</span>
        </div>
      )}

      {/* workers */}
      {list.map((w, i) => {
        const pop = springAt(t, childAt(i), {damping: 11, stiffness: 200, fps});
        if (pop <= 0) return null;
        const p = plan[i];
        const fillK = ramp(t, fillAt(i), p.fillDur, easeInOut);
        const fill = Math.min(fillK, p.stopAt);
        const finished = t >= doneAt(i);
        const failed = p.status === 'fail' && finished;
        const barCol = failed ? c.negative : c.positive;
        const shimmer = p.status === 'running' && fillK >= p.stopAt ? 0.55 + 0.45 * Math.sin(t * 7 + i) : 1;
        const x = childX(i);
        const border = failed ? c.negative : c.accent2;
        return (
          <React.Fragment key={i}>
            {nodeBox(x, rowY, S, border, failed ? c.negative : c.accent2, pop, `w${i}`, glowy ? border : null)}
            {p.status === 'done' && finished && (
              <div style={{position: 'absolute', left: x, top: rowY, width: S, height: S, transform: 'translate(-50%,-50%)', borderRadius: theme.radius.card,
                border: `${Math.max(2.5, theme.hairline * 2.5)}px solid ${c.positive}`, opacity: ramp(t, doneAt(i), s(0.25)),
                boxShadow: glowy ? `0 0 18px ${c.positive}` : 'none'}} />
            )}
            <div style={{position: 'absolute', left: x - barW / 2, top: barY, width: barW, height: barH, borderRadius: theme.radius.pill > 10 ? barH : 2,
              background: c.line, overflow: 'hidden', opacity: clamp01(pop)}}>
              <div style={{width: `${fill * 100}%`, height: '100%', background: barCol, opacity: shimmer, borderRadius: 'inherit'}} />
            </div>
            {w.label && (
              <div style={font(theme, 'body', {position: 'absolute', left: x, top: barY + barH + 16, transform: 'translateX(-50%)', width: Math.max(140, spacing - 16), textAlign: 'center',
                fontSize: Math.min(30, Math.max(22, spacing * 0.12)), fontWeight: 700, color: failed ? c.text : c.textMuted, opacity: clamp01(pop),
                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'})}>{w.label}</div>
            )}
          </React.Fragment>
        );
      })}

      {/* concept slab */}
      {label && (
        <div style={{position: 'absolute', left: 960, top: 850, transform: `translate(-50%,-50%) scale(${0.9 + 0.1 * labelIn})`, opacity: labelIn}}>
          <div style={font(theme, 'display', {fontSize: 92, lineHeight: 1, color: c.onAccent, background: c.accent, padding: '16px 36px 18px', borderRadius: theme.radius.small,
            textTransform: 'uppercase', letterSpacing: '0.02em', whiteSpace: 'nowrap', maxWidth: 1100, overflow: 'hidden', textOverflow: 'ellipsis',
            clipPath: `inset(0 ${(1 - labelIn) * 50}% 0 ${(1 - labelIn) * 50}%)`, boxShadow: glowy ? `0 0 40px ${c.accent}` : 'none'})}>{label}</div>
        </div>
      )}
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <FanoutTree
      theme={theme}
      command="/audit-store"
      workers={[
        {label: 'Listings', status: 'done'},
        {label: 'Reviews', status: 'done'},
        {label: 'Pricing', status: 'done'},
        {label: 'Ad spend', status: 'fail'},
        {label: 'Inventory', status: 'done'},
      ]}
      label="Subagents"
    />
  );
}
