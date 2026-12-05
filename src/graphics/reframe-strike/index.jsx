import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOut, easeInOut, clamp01, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';

export const meta = {
  slug: 'reframe-strike',
  name: 'Reframe Strike',
  category: 'Text & captions',
  kind: 'scene',
  purpose: 'Corrects an idea in front of the viewer: "X is not Y, it\'s Z". The wrong answer types in, gets struck through, and the right one builds underneath (or is written in above the struck word). A stack mode strikes a run of values, like years of missed predictions.',
  whenToUse: 'Myth-vs-reality beats and redefinitions: "automation isn\'t fewer people, it\'s more output per person", "it\'s not a prompt problem, it\'s a process problem", or "they said next year in 2023, 2024, 2025...".',
  avoid: 'Long sentences (keep each line under ~30 characters), more than one correction per scene, or stacks of more than 8 values.',
  durationInFrames: 150,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'mode', type: "'equation' | 'swap' | 'stack'", default: "'equation'", description: 'Equation: subject, "≠ wrong" (struck), "= right" lines. Swap: one sentence, one word struck and a replacement written above it. Stack: a column of values struck one by one, one kept.'},
    {name: 'subject', type: 'string', default: "'Automation'", description: 'Equation: the term being redefined (top line).'},
    {name: 'not', type: 'string', default: "'fewer people'", description: 'Equation: the wrong definition, struck through.'},
    {name: 'is', type: 'string | string[]', default: "'more output per person'", description: 'Equation: the right definition; an array adds more "=" lines.'},
    {name: 'accent', type: 'string', default: "''", description: 'Equation: words inside `is` to colour with the accent.'},
    {name: 'sentence', type: 'string', default: "'It is a prompt problem'", description: 'Swap: the sentence.'},
    {name: 'strike', type: 'string', default: "'prompt'", description: 'Swap: the word inside the sentence to strike.'},
    {name: 'replacement', type: 'string', default: "'process'", description: 'Swap: the word written in above the struck one.'},
    {name: 'items', type: 'string[]', default: "['2023','2024','2025','2026']", description: 'Stack: the values, top to bottom.'},
    {name: 'keep', type: 'number', default: 'items.length - 1', description: 'Stack: index left unstruck and emphasised.'},
    {name: 'note', type: 'string', default: "''", description: 'Stack: 1 to 3 words beside the arrow pointing at the kept value.'},
  ],
  sources: [
    {creator: 'Ali Abdaal', videoId: 'vghv2DLGvVg', t: '11:28', seconds: 688, note: '"Financial security ≠ a steady job" types word by word, the second line is struck left to right and drops to half opacity, then "= the ability..." builds below with accent operators.'},
    {creator: 'Kurzgesagt', videoId: '_Jm620Z6wyo', t: '6:26', seconds: 386, note: 'One word in a headline struck by a wavy magenta line, the replacement written above it with a small tilt and overshoot.'},
    {creator: 'Fireship', videoId: '_uakNjlJ718', t: '2:40', seconds: 160, note: 'A card slides down holding a column of years, each crossed out in turn, a red arrow aimed at the one that matters.'},
  ],
};

const DESIGN = 5;

const words = (s) => String(s).split(/\s+/).filter(Boolean);

// Word-by-word type-in. Each word rises a few px and fades from dim to full.
function TypeLine({theme, text, start, gap, t, style, accentWords = [], dimmed = 0}) {
  const c = theme.colors;
  const acc = new Set(accentWords.map((w) => w.toLowerCase().replace(/[^\p{L}\p{N}%$]/gu, '')));
  return (
    <>
      {words(text).map((w, i) => {
        const k = ramp(t, start + i * gap, 0.22, easeOut);
        const isAcc = acc.has(w.toLowerCase().replace(/[^\p{L}\p{N}%$]/gu, ''));
        return (
          <span key={i} style={{
            display: 'inline-block', marginRight: '0.26em', opacity: k * (1 - dimmed * 0.6),
            transform: `translateY(${(1 - k) * 10}px)`,
            color: isAcc ? c.accent : dimmed > 0.5 ? c.textMuted : c.text,
            textShadow: isAcc ? theme.glow(c.accent) : 'none',
            ...style,
          }}>{w}</span>
        );
      })}
    </>
  );
}

// Straight strike bar that grows left to right over its parent.
function StrikeBar({theme, p, h}) {
  const c = theme.colors;
  return (
    <div style={{
      position: 'absolute', left: '-2%', top: '52%', height: h, width: `${clamp01(p) * 102}%`, transform: 'translateY(-50%)',
      background: c.accent, borderRadius: theme.radius.pill > 10 ? h : 0, boxShadow: theme.glow(c.accent) !== 'none' ? `0 0 14px ${c.accent}` : 'none',
    }} />
  );
}

function Equation({theme, t, S, subject, not, is, accent}) {
  const c = theme.colors;
  const lines = Array.isArray(is) ? is.slice(0, 3) : [is];
  const longest = Math.max(subject.length, not.length + 2, ...lines.map((l) => String(l).length + 2), 1);
  const fs = Math.min(140, 1600 / (longest * 0.56));
  const fsSub = Math.min(fs * 1.25, 1500 / (Math.max(1, subject.length) * 0.58));
  const gap = S(0.11);
  const notAt = S(0.75);
  const strikeAt = S(1.75);
  const strike = ramp(t, strikeAt, S(0.32), easeInOut);
  const isAt = S(2.3);
  const accentWords = accent ? words(accent) : [];
  const op = (glyph, at) => (
    <span style={font(theme, 'display', {
      display: 'inline-block', width: fs * 0.95, color: c.accent, opacity: ramp(t, at, 0.2), textShadow: theme.glow(c.accent),
    })}>{glyph}</span>
  );
  const lineStyle = font(theme, 'display', {fontSize: fs, lineHeight: 1.22, whiteSpace: 'nowrap'});
  return (
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: fs * 0.12}}>
      <div style={font(theme, 'display', {fontSize: fsSub, lineHeight: 1.15, whiteSpace: 'nowrap', marginBottom: fs * 0.14})}>
        <TypeLine theme={theme} text={subject} start={S(0.15)} gap={gap} t={t} />
      </div>
      <div style={lineStyle}>
        {op('≠', notAt)}
        <span style={{position: 'relative', display: 'inline-block'}}>
          <TypeLine theme={theme} text={not} start={notAt + S(0.08)} gap={gap} t={t} dimmed={strike} style={{marginRight: 0, paddingRight: '0.26em'}} />
          {strike > 0 ? <StrikeBar theme={theme} p={strike} h={Math.max(5, fs * 0.075)} /> : null}
        </span>
      </div>
      {lines.map((l, i) => (
        <div key={i} style={lineStyle}>
          {op('=', isAt + i * S(0.6))}
          <TypeLine theme={theme} text={l} start={isAt + i * S(0.6) + S(0.08)} gap={gap} t={t} accentWords={accentWords} />
        </div>
      ))}
    </div>
  );
}

function Swap({theme, t, S, fps, sentence, strike, replacement}) {
  const c = theme.colors;
  const ws = words(sentence);
  const idx = ws.findIndex((w) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '') === String(strike).toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''));
  const fs = Math.min(116, 1560 / (Math.max(1, sentence.length) * 0.56));
  const gap = S(0.11);
  const strikeAt = S(0.25) + ws.length * gap + S(0.35);
  const p = ramp(t, strikeAt, S(0.3), easeInOut);
  const pop = springAt(t, strikeAt + S(0.34), {damping: 10, stiffness: 190, fps});
  const h = Math.max(5, fs * 0.07);
  return (
    <div style={font(theme, 'display', {fontSize: fs, lineHeight: 1.2, whiteSpace: 'nowrap', textAlign: 'center'})}>
      {ws.map((w, i) => {
        const k = ramp(t, S(0.25) + i * gap, 0.22, easeOut);
        const isHit = i === idx;
        return (
          <span key={i} style={{
            position: 'relative', display: 'inline-block', marginRight: i < ws.length - 1 ? '0.26em' : 0,
            opacity: k, transform: `translateY(${(1 - k) * 10}px)`,
          }}>
            <span style={{opacity: isHit ? 1 - p * 0.45 : 1, color: isHit && p > 0.5 ? c.textMuted : c.text}}>{w}</span>
            {isHit && p > 0 ? (() => {
              // Viewbox matched to the word's approximate pixel size so the stroke is not distorted.
              const W = Math.max(1, w.length * fs * 0.56);
              const H = h * 3.4;
              const seg = 6;
              let d = `M0 ${H * 0.6}`;
              for (let j = 1; j <= seg; j++) {
                const x0 = (W * (j - 1)) / seg;
                const x1 = (W * j) / seg;
                d += ` Q${((x0 + x1) / 2).toFixed(1)} ${(j % 2 ? H * 0.05 : H * 0.95).toFixed(1)} ${x1.toFixed(1)} ${(H * 0.5).toFixed(1)}`;
              }
              return (
                <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{position: 'absolute', left: '-4%', top: '52%', width: '108%', height: H, transform: 'translateY(-50%)', overflow: 'visible'}}>
                  <path d={d} pathLength={1} fill="none" stroke={c.accent} strokeWidth={h} strokeLinecap="round" strokeLinejoin="round"
                    strokeDasharray="1 1" strokeDashoffset={1 - p} />
                </svg>
              );
            })() : null}
            {isHit && pop > 0 ? (
              <span style={font(theme, 'display', {
                position: 'absolute', left: '50%', bottom: '86%', fontSize: fs * 0.8, lineHeight: 1, color: c.accent, whiteSpace: 'nowrap',
                transform: `translateX(-50%) translateY(${(1 - clamp01(pop)) * 18}px) rotate(${-4 - (1 - clamp01(pop)) * 6}deg) scale(${0.7 + 0.3 * pop})`,
                transformOrigin: '50% 100%', opacity: clamp01(pop * 1.6), textShadow: theme.glow(c.accent),
              })}>{replacement}</span>
            ) : null}
          </span>
        );
      })}
    </div>
  );
}

function Stack({theme, t, S, fps, items, keep, note}) {
  const c = theme.colors;
  const list = items.slice(0, 8);
  const n = Math.max(1, list.length);
  const k = keep == null ? n - 1 : Math.max(0, Math.min(n - 1, keep));
  const longest = Math.max(1, ...list.map((s) => String(s).length));
  const fs = Math.min(140, 840 / (n * 1.14), 760 / (longest * 0.62));
  const drop = springAt(t, 0, {damping: 15, stiffness: 150, fps});
  const order = list.map((_, i) => i).filter((i) => i !== k);
  const strikeStart = S(0.6);
  const each = S(0.28);
  const doneAt = strikeStart + order.length * each;
  const keepPop = springAt(t, doneAt + S(0.05), {damping: 10, stiffness: 200, fps});
  const arrowP = ramp(t, doneAt + S(0.15), S(0.35), easeInOut);
  const noteIn = ramp(t, doneAt + S(0.4), S(0.3));
  const h = Math.max(5, fs * 0.075);
  // The arrow + note hang off the kept value's right side: shift the column left by half their width so the group stays centred.
  const noteFs = Math.max(24, fs * 0.34);
  const extra = fs * 1.9 + (note ? fs * 0.2 + String(note).length * noteFs * 0.82 : 0);
  return (
    <div style={{transform: `translate(${(-extra / 2) * ramp(t, doneAt - S(0.1), S(0.45), easeInOut)}px, ${(1 - drop) * -520}px)`, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: fs * 0.08}}>
      {list.map((s, i) => {
        const oi = order.indexOf(i);
        const p = oi < 0 ? 0 : ramp(t, strikeStart + oi * each, S(0.2), easeOut);
        const isKeep = i === k;
        const sc = isKeep ? 1 + 0.16 * clamp01(keepPop) + (keepPop > 1 ? (keepPop - 1) * 0.2 : 0) : 1;
        return (
          <div key={i} style={font(theme, 'display', {
            position: 'relative', fontSize: fs, lineHeight: 1.08, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums',
            color: isKeep && keepPop > 0.3 ? c.accent : p > 0.5 ? c.textMuted : c.text, opacity: 1 - p * 0.5,
            textShadow: isKeep && keepPop > 0.3 ? theme.glow(c.accent) : 'none',
            transform: `scale(${sc})`,
          })}>
            {s}
            {p > 0 ? <StrikeBar theme={theme} p={p} h={h} /> : null}
            {isKeep && arrowP > 0 ? (
              <div style={{position: 'absolute', left: '100%', top: '50%', transform: 'translateY(-50%)', display: 'flex', alignItems: 'center', marginLeft: fs * 0.3}}>
                <svg width={fs * 1.6} height={fs * 0.6} viewBox="0 0 160 60" style={{overflow: 'visible', flex: 'none'}}>
                  <path d="M156 30 L14 30" pathLength={1} fill="none" stroke={c.accent} strokeWidth={9} strokeLinecap="round" strokeDasharray="1 1" strokeDashoffset={1 - arrowP} />
                  {arrowP > 0.85 ? <path d="M40 8 L12 30 L40 52" fill="none" stroke={c.accent} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" /> : null}
                </svg>
                {note ? (
                  <div style={font(theme, 'label', {fontSize: noteFs, color: c.text, marginLeft: fs * 0.2, opacity: noteIn, transform: `translateX(${(1 - noteIn) * -12}px)`, whiteSpace: 'nowrap'})}>{note}</div>
                ) : null}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export default function ReframeStrike({
  theme: th = 'studio', mode = 'equation',
  subject = 'Automation', not = 'fewer people', is = 'more output per person', accent = '',
  sentence = 'It is a prompt problem', strike = 'prompt', replacement = 'process',
  items = ['2023', '2024', '2025', '2026'], keep = null, note = '',
}) {
  const theme = resolveTheme(th);
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const S = useTimeScale(DESIGN);
  const bgIn = ramp(t, 0, S(0.3));
  const out = ramp(t, dur - S(0.45), S(0.4), easeInOut);

  const body = mode === 'swap'
    ? <Swap theme={theme} t={t} S={S} fps={fps} sentence={sentence} strike={strike} replacement={replacement} />
    : mode === 'stack'
      ? <Stack theme={theme} t={t} S={S} fps={fps} items={items} keep={keep} note={note} />
      : <Equation theme={theme} t={t} S={S} subject={subject} not={not} is={is} accent={accent} />;

  return (
    <AbsoluteFill style={{opacity: bgIn}}>
      <SceneBackground theme={theme} />
      <AbsoluteFill style={{
        alignItems: 'center', justifyContent: 'center', padding: '0 160px',
        opacity: 1 - out, filter: out > 0.01 ? `blur(${out * 8}px)` : 'none', transform: `translateY(${-out * 14}px)`,
        color: theme.colors.text,
      }}>
        {body}
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return <ReframeStrike theme={theme} mode="equation" subject="Automation" not="fewer people" is="more output per person" accent="more output" />;
}
