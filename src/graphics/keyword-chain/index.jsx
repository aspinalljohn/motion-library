import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useTimeScale, ramp, easeOut, easeInOut, easeIn} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';

export const meta = {
  slug: 'keyword-chain',
  name: 'Keyword Chain',
  category: 'Text & captions',
  kind: 'scene',
  purpose: 'Turns a spoken progression into a vertical chain: each stage word rises in as it is said, linked to the last by a small connector ("becomes" or an arrow). The stack re-centres as it grows and the newest word carries the emphasis.',
  whenToUse: 'When you say a sequence where one thing turns into the next: "a prompt becomes a workflow becomes an agent", "idea, draft, ship". Optional intro shows a stat first that sinks away as the chain starts.',
  avoid: 'More than 5 words, or words longer than one or two short words each. Lists without an order (use a list graphic).',
  durationInFrames: 180,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'words', type: 'string[]', default: '[]', description: 'The stages, top to bottom (2-5).'},
    {name: 'connector', type: 'string', default: "''", description: 'Small word between stages, e.g. "becomes", "then". Empty draws a down arrow.'},
    {name: 'intro', type: 'string', default: "''", description: 'Optional stat or phrase shown first; it blurs out under the chain as the first word lands.'},
    {name: 'gap', type: 'number', default: '0.85', description: 'Seconds between words. Match to speech.'},
    {name: 'emphasis', type: "'current' | 'all'", default: "'current'", description: "current: newest word in accent, earlier ones dim. all: every word stays bright, last in accent."},
  ],
  sources: [{creator: 'PolyMatter', videoId: 'j2QEieIiiXg', t: '1:22', seconds: 82, note: 'A stat blurs out and "SURPRISE / becomes / FRUSTRATION / becomes / DESPERATION" stacks in tracked caps, connectors small and light, earlier words nudging up as each new one slides in. Repeats at 1:30.'}],
};

export default function KeywordChain({theme: th = 'studio', words = [], connector = '', intro = '', gap = 0.85, emphasis = 'current'}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const s = useTimeScale(6);
  const glowy = theme.glow(c.accent) !== 'none';
  const lifted = theme.shadow !== 'none';
  const list = words.slice(0, 6);
  const n = Math.max(1, list.length);

  // Type size: fit the full chain in ~860px tall and ~920px wide (keeps the lower-right corner clear).
  const longest = Math.max(1, ...list.map((w) => w.length));
  const fs = Math.max(56, Math.min(132, 860 / (n * 1.1 + (n - 1) * 0.66), 920 / (longest * 0.7)));
  const wordH = fs * 1.1;
  const connH = fs * 0.66;
  const connFs = Math.max(22, Math.min(34, fs * 0.27));

  // Timeline.
  const bgIn = ramp(t, 0, s(0.35));
  const start = intro ? s(1.35) : s(0.25);
  const g = s(gap);
  const wordAt = (i) => start + i * g;
  const connAt = (i) => wordAt(i + 1) - s(0.3);
  const exit = ramp(t, dur - 0.5, 0.45, easeIn);

  // Build the stack: words with connectors between them.
  const items = [];
  list.forEach((w, i) => {
    if (i > 0) items.push({kind: 'conn', at: connAt(i - 1), h: connH});
    items.push({kind: 'word', text: w, i, at: wordAt(i), h: wordH});
  });
  const prog = items.map((it) => ramp(t, it.at, s(0.45), easeOut));
  const grow = items.map((it) => ramp(t, it.at, s(0.5), easeInOut));
  const total = items.reduce((a, it, j) => a + it.h * grow[j], 0);
  let y = 540 - total / 2;

  const introIn = intro ? ramp(t, s(0.15), s(0.4)) : 0;
  const introOut = intro ? ramp(t, start - s(0.2), s(0.5), easeInOut) : 0;
  const shadow = (col) => (glowy ? theme.glow(col) : lifted ? '0 6px 30px rgba(0,0,0,.35)' : 'none');

  return (
    <AbsoluteFill style={{opacity: bgIn * (1 - exit), filter: exit > 0 ? `blur(${exit * 8}px)` : 'none'}}>
      <SceneBackground theme={theme} />

      {intro && introOut < 1 && (
        <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', opacity: introIn * (1 - introOut), filter: introOut > 0 ? `blur(${introOut * 12}px)` : 'none', transform: `scale(${1 - introOut * 0.08})`}}>
          <div style={font(theme, 'display', {fontSize: Math.min(150, 1500 / Math.max(1, intro.length * 0.62)), color: c.text, textShadow: lifted ? '0 6px 30px rgba(0,0,0,.35)' : 'none', textAlign: 'center', whiteSpace: 'nowrap', textTransform: 'uppercase', letterSpacing: '0.02em'})}>{intro}</div>
        </AbsoluteFill>
      )}

      {items.map((it, j) => {
        const top = y;
        y += it.h * grow[j];
        const a = prog[j];
        if (a <= 0) return null;
        const base = {position: 'absolute', left: 0, width: 1920, top, height: it.h, display: 'flex', alignItems: 'center', justifyContent: 'center',
          opacity: a, transform: `translateY(${(1 - a) * 46}px)`, filter: a < 1 ? `blur(${(1 - a) * 10}px)` : 'none'};
        if (it.kind === 'conn') {
          return (
            <div key={j} style={base}>
              {connector ? (
                <div style={font(theme, 'label', {fontSize: connFs, color: c.textMuted})}>{connector}</div>
              ) : (
                <svg width={40} height={it.h * 0.7} viewBox={`0 0 40 ${it.h * 0.7}`} style={{overflow: 'visible'}}>
                  <line x1={20} y1={4} x2={20} y2={it.h * 0.7 - 6} stroke={c.textMuted} strokeWidth={4} strokeLinecap="round" />
                  <polyline points={`8,${it.h * 0.7 - 18} 20,${it.h * 0.7 - 5} 32,${it.h * 0.7 - 18}`} fill="none" stroke={c.textMuted} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </div>
          );
        }
        const isLast = it.i === list.length - 1;
        const on = ramp(t, it.at + s(0.1), s(0.3));
        const off = isLast ? 0 : ramp(t, wordAt(it.i + 1) + s(0.1), s(0.35));
        const emph = emphasis === 'all' ? (isLast ? on : 0) : on * (1 - off);
        const fade = emphasis === 'all' ? 0 : off * 0.4;
        const word = {fontSize: fs, lineHeight: 1, whiteSpace: 'nowrap', textTransform: 'uppercase', letterSpacing: '0.03em'};
        return (
          <div key={j} style={base}>
            <div style={{position: 'relative', opacity: 1 - fade}}>
              <div style={font(theme, 'display', {...word, color: c.text, opacity: 1 - emph, textShadow: lifted ? '0 6px 30px rgba(0,0,0,.35)' : 'none'})}>{it.text}</div>
              <div style={font(theme, 'display', {...word, position: 'absolute', inset: 0, color: c.accent, opacity: emph, textShadow: shadow(c.accent)})}>{it.text}</div>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return <KeywordChain theme={theme} words={['Prompt', 'Workflow', 'Agent', 'Business']} connector="becomes" />;
}
