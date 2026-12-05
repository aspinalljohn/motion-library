import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, useTimeScale, ramp, springAt, easeOut, easeInOut, easeIn, clamp01} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';
import {trim, measure, pointAt, partialD, arrowHead, inRect} from './geom.js';

export const meta = {
  slug: 'loop-cycle',
  name: 'Loop Cycle',
  category: 'Diagrams',
  kind: 'scene',
  purpose: 'Two to five stages sit round a loop; curved arrows draw from one to the next until the circle closes, then a pulse keeps travelling round and each stage lights as it passes. The loop itself is the point: it never ends.',
  whenToUse: 'When you describe a round trip or a feedback loop: "the agent runs, you review the output, that feedback fixes the prompt, and it runs again", "launch, measure ACOS, adjust bids". Also input/output pairs like encrypt and decrypt.',
  avoid: 'More than 5 stages, or a one-way process with an end (use trigger-flow). Stage names longer than two or three words.',
  durationInFrames: 180,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'stages', type: "{label: string, kind?: 'tag' | 'word'}[]", default: '[]', description: 'Stages clockwise from the top (2-5). tag: tinted label chip. word: big plain word.'},
    {name: 'center', type: 'string', default: "''", description: 'Optional word in the middle once the loop closes (e.g. "Feedback loop").'},
    {name: 'style', type: "'drawn' | 'clean'", default: "'drawn'", description: 'drawn: thick marker arrows with a slight hand wobble. clean: thin even strokes.'},
    {name: 'period', type: 'number', default: '2.6', description: 'Seconds for the pulse to go once round.'},
    {name: 'laps', type: 'boolean', default: 'false', description: 'Big lap counter (×1, ×2, ...) in the middle that ticks each time the pulse completes a round.'},
  ],
  sources: [{creator: 'Fireship', videoId: '_uakNjlJ718', t: '1:10', seconds: 70, note: 'HELLO / PRIVATE / X#7$Q / PUBLIC at four points; cream hand-drawn arrows with arrowheads draw between them one by one (~0.35 s each, ~0.4 s apart) until the loop closes. Repeats at 1:14 and 1:17.'}],
};

const TAU = Math.PI * 2;

export default function LoopCycle({
  theme: th = 'studio', stages = [], center = '', style = 'drawn', period = 2.6, laps = false,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const s = useTimeScale(6);
  const glowy = theme.glow(c.accent) !== 'none';
  const lifted = theme.shadow !== 'none';
  const drawn = style !== 'clean';
  const list = stages.slice(0, 5);
  const n = Math.max(1, list.length);

  // Ellipse the stages sit on (kept left of the lower-right corner).
  const E = {x: 930, y: 530, rx: n === 2 ? 470 : 450, ry: n === 2 ? 230 : 300};
  const ang = (i) => (n === 2 ? Math.PI + i * Math.PI : -Math.PI / 2 + (i * TAU) / n);
  const wob = (a) => (drawn ? 1 + 0.018 * Math.sin(a * 5 + 1.3) + 0.01 * Math.sin(a * 11 + 0.4) : 1);
  const onE = (a) => [E.x + Math.cos(a) * E.rx * wob(a), E.y + Math.sin(a) * E.ry * wob(a)];

  // Stage boxes (approximate text boxes, used to trim the arrows).
  const boxes = list.map((st, i) => {
    const word = st.kind === 'word';
    const len = (st.label || '').length;
    const fs = word ? Math.max(54, Math.min(86, 640 / Math.max(1, len * 0.62))) : Math.max(34, Math.min(48, 520 / Math.max(1, len * 0.62)));
    const w = word ? len * fs * 0.62 + 20 : len * fs * 0.7 + 64;
    const h = word ? fs * 1.15 : fs + 40;
    const [x, y] = onE(ang(i));
    return {word, fs, w, h, x, y, rect: {x: x - w / 2, y: y - h / 2, w, h}};
  });

  // Arrow i runs from stage i to stage i+1 along the ellipse (clockwise).
  const arrows = list.map((_, i) => {
    const a0 = ang(i), a1 = i === n - 1 ? ang(0) + TAU : ang(i + 1);
    const pts = Array.from({length: 97}, (_, k) => onE(a0 + ((a1 - a0) * k) / 96));
    const tr = trim(pts, boxes[i].rect, boxes[(i + 1) % n].rect, drawn ? 26 : 22);
    // pull the ends in a touch more so arrowheads breathe
    return measure(tr.length > 8 ? tr.slice(2, -2) : tr);
  });

  // Timeline.
  const bgIn = ramp(t, 0, s(0.35));
  const stageAt = (i) => s(0.1) + i * s(0.09);
  const arrowAt = (i) => s(0.55) + i * s(0.42);
  const arrowDur = s(0.38);
  const closed = arrowAt(n - 1) + arrowDur;
  const pulseIn = list.length > 1 ? ramp(t, closed, s(0.3)) : 0;
  const centerIn = ramp(t, closed - s(0.1), s(0.45));
  const exit = ramp(t, dur - 0.5, 0.45, easeIn);

  // Pulse angle (starts at the first stage, travels clockwise).
  const per = Math.max(0.8, s(period));
  const ph = t > closed ? (t - closed) / per : 0;
  const pa = ang(0) + ph * TAU;
  const lap = Math.floor(ph) + 1;
  const tick = ph >= 1 ? 1 - clamp01((ph % 1) / 0.12) : 0;
  const near = (i) => {
    let d = (((pa - ang(i)) % TAU) + TAU) % TAU;
    d = Math.min(d, TAU - d);
    return pulseIn * clamp01(1 - d / 0.45);
  };

  // Centre word must fit between the stages on either side of the middle.
  const midBoxes = boxes.filter((b) => Math.abs(b.y - E.y) < b.h);
  const leftEdge = Math.max(E.x - E.rx * 0.8, ...midBoxes.filter((b) => b.x < E.x).map((b) => b.rect.x + b.w));
  const rightEdge = Math.min(E.x + E.rx * 0.8, ...midBoxes.filter((b) => b.x > E.x).map((b) => b.rect.x));
  const centerW = Math.max(160, Math.min(rightEdge - E.x, E.x - leftEdge) * 2 - 70);
  const centerFs = Math.max(22, Math.min(38, centerW / Math.max(1, center.length * 0.9)));
  const strokeCol = drawn ? c.text : c.textMuted;
  const sw = drawn ? 7 : 4;
  const headSize = drawn ? 26 : 18;
  const comet = Array.from({length: 7}, (_, k) => onE(pa - k * 0.035));

  return (
    <AbsoluteFill style={{opacity: bgIn * (1 - exit), transform: `scale(${1 - exit * 0.03})`}}>
      <SceneBackground theme={theme} />

      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        {arrows.map((m, i) => {
          const k = ramp(t, arrowAt(i), arrowDur, easeInOut);
          if (k <= 0 || m.len <= 0) return null;
          const tip = pointAt(m, k);
          const headK = ramp(t, arrowAt(i) + arrowDur * 0.8, s(0.12));
          return (
            <g key={i}>
              <path d={partialD(m, k)} fill="none" stroke={strokeCol} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
              {headK > 0 && (
                <path d={arrowHead(tip.x, tip.y, tip.a, headSize * headK, drawn ? 0.62 : 0.55)} fill="none" stroke={strokeCol} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
              )}
            </g>
          );
        })}
        {/* comet pulse, under the stages */}
        {pulseIn > 0 && comet.map(([x, y], k) => (
          <circle key={k} cx={x} cy={y} r={(drawn ? 14 : 11) * (1 - k * 0.11)} fill={c.accent}
            opacity={boxes.some((b) => inRect([x, y], b.rect, 18)) ? 0 : pulseIn * (k === 0 ? 1 : 0.45 * (1 - k / 7))}
            style={{filter: k === 0 && glowy ? `drop-shadow(0 0 10px ${c.accent})` : 'none'}} />
        ))}
      </svg>

      {/* Stages */}
      {list.map((st, i) => {
        const b = boxes[i];
        const pop = springAt(t, stageAt(i), {damping: 13, stiffness: 190, fps});
        if (pop <= 0) return null;
        const hi = near(i);
        const tint = c.tints[i % c.tints.length];
        const scale = pop * (1 + hi * 0.06);
        if (b.word) {
          return (
            <div key={i} style={font(theme, 'display', {position: 'absolute', left: b.x, top: b.y, transform: `translate(-50%,-50%) scale(${scale})`,
              fontSize: b.fs, lineHeight: 1, whiteSpace: 'nowrap', textTransform: 'uppercase', letterSpacing: '0.02em',
              color: hi > 0.4 ? c.accent : c.text, textShadow: hi > 0.4 && glowy ? theme.glow(c.accent) : lifted ? '0 6px 24px rgba(0,0,0,.35)' : 'none'})}>{st.label}</div>
          );
        }
        return (
          <div key={i} style={font(theme, 'label', {position: 'absolute', left: b.x, top: b.y, transform: `translate(-50%,-50%) scale(${scale})`,
            fontSize: b.fs, lineHeight: 1, whiteSpace: 'nowrap', color: c.bg, background: tint, padding: '20px 32px', borderRadius: theme.radius.small,
            letterSpacing: '0.06em', boxShadow: hi > 0 ? `0 0 0 ${hi * 6}px ${c.accent}${glowy ? `, 0 0 ${hi * 30}px ${c.accent}` : ''}` : theme.shadow})}>{st.label}</div>
        );
      })}

      {/* Centre word */}
      {(center || laps) && (
        <div style={{position: 'absolute', left: E.x, top: E.y, transform: `translate(-50%,-50%) translateY(${(1 - centerIn) * 14}px)`, opacity: centerIn, textAlign: 'center'}}>
          {center && <div style={font(theme, 'label', {fontSize: centerFs, color: c.textMuted, whiteSpace: 'nowrap', maxWidth: centerW, overflow: 'hidden', textOverflow: 'ellipsis'})}>{center}</div>}
          {laps && (
            <div style={font(theme, 'display', {fontSize: 96, lineHeight: 1.05, marginTop: center ? 6 : 0, transform: `scale(${1 + tick * 0.18})`, color: c.accent, textShadow: glowy ? theme.glow(c.accent) : 'none'})}>×{lap}</div>
          )}
        </div>
      )}
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <LoopCycle
      theme={theme}
      stages={[
        {label: 'Prompt', kind: 'word'},
        {label: 'Agent runs', kind: 'tag'},
        {label: 'Output', kind: 'word'},
        {label: 'Your review', kind: 'tag'},
      ]}
      center="Every run"
      laps
    />
  );
}
