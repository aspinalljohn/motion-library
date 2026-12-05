import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useTimeScale, ramp, easeOut, easeInOut, easeIn, clamp01} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';

export const meta = {
  slug: 'statement-build',
  name: 'Statement Build',
  category: 'Text & captions',
  kind: 'scene',
  purpose: 'Puts one thesis sentence on screen and builds it word by word with the voice. The next word waits as a faint ghost before it inks in, and the key phrase lands in the accent display face so the emphasis is visible.',
  whenToUse: 'For the one line the video hangs on: the thesis in the hook, a reframe, the takeaway before the outro. Use split mode for a cold-open title that frames a face: first part across the top, the rest along the bottom.',
  avoid: 'More than about 18 words, or more than one statement per beat. Lines that are not worth reading in full; use phrase captions for running speech.',
  durationInFrames: 180,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'text', type: 'string', default: "''", description: 'The statement. In split mode a "|" marks where the top line ends and the bottom line starts.'},
    {name: 'accent', type: 'string | string[]', default: "''", description: 'Phrase(s) inside the text to set in the accent display face.'},
    {name: 'mode', type: "'block' | 'split'", default: "'block'", description: 'block: large left-aligned paragraph. split: heavy caps, top line centred at the top, bottom line along the bottom-left, face left clear in the middle.'},
    {name: 'wordTimes', type: 'number[]', default: 'even spacing', description: 'Seconds (from the start of the Sequence) each word lands. Use word timestamps from the transcript.'},
    {name: 'gap', type: 'number', default: '0.26', description: 'Seconds between words when wordTimes is not given.'},
    {name: 'background', type: 'src | ReactNode', default: 'none', description: 'Footage behind the text (split mode: the face shot). Omit for the branded ground.'},
  ],
  sources: [
    {creator: 'Ali Abdaal', videoId: 'vghv2DLGvVg', t: '0:38', seconds: 38, note: 'Large serif statement builds one word at a time; the next word sits as a pale placeholder before it inks; key phrases turn salmon. Also 0:42, 11:02, 13:22.'},
    {creator: 'Alex Hormozi', videoId: 'pwZJcLZc3_Y', t: '0:01', seconds: 1, note: 'Cold-open title split top and bottom around the subject: "MORE MONEY" at the top, "THAN YOU DESERVE" bottom-left, each word blurring in on the beat and holding across cuts.'},
  ],
};

const norm = (w) => w.toLowerCase().replace(/[^a-z0-9%$']/g, '');

// Indexes of words covered by any accent phrase.
function accentSet(words, accent) {
  const out = new Set();
  const phrases = (Array.isArray(accent) ? accent : [accent]).filter(Boolean);
  for (const ph of phrases) {
    const a = ph.split(/\s+/).map(norm).filter(Boolean);
    if (!a.length) continue;
    for (let i = 0; i + a.length <= words.length; i++) {
      if (a.every((w, j) => norm(words[i + j]) === w)) { a.forEach((_, j) => out.add(i + j)); break; }
    }
  }
  return out;
}

// Greedy wrap estimate so the block picks the largest size that fits.
function fitBlock(words, acc, width, height) {
  for (let fs = 118; fs > 44; fs -= 4) {
    let lines = 1, x = 0;
    words.forEach((w, i) => {
      const ww = w.length * fs * (acc.has(i) ? 0.6 : 0.52);
      const add = (x > 0 ? fs * 0.27 : 0) + ww;
      if (x + add > width && x > 0) { lines += 1; x = ww; } else x += add;
    });
    if (lines * fs * 1.16 <= height) return fs;
  }
  return 44;
}

export default function StatementBuild({theme: th = 'studio', text = '', accent = '', mode = 'block', wordTimes, gap = 0.26, background}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const s = useTimeScale(6);
  const glowy = theme.glow(c.accent) !== 'none';
  const lifted = theme.shadow !== 'none';

  const split = mode === 'split';
  const parts = split && text.includes('|') ? text.split('|') : [text];
  const lineWords = parts.map((p) => p.trim().split(/\s+/).filter(Boolean));
  const words = lineWords.flat();
  const acc = accentSet(words, accent);
  const landAt = (i) => (wordTimes && wordTimes[i] != null ? wordTimes[i] : s(0.3) + i * s(gap));

  const bgIn = ramp(t, 0, s(0.3));
  const exit = ramp(t, dur - 0.4, 0.35, easeIn);

  if (split) {
    // Heavy caps; one size for both lines, fitted to the longer one.
    const top = lineWords[0] || [];
    const bot = lineWords.slice(1).flat();
    const len = (ws) => ws.join(' ').length;
    const fs = Math.max(56, Math.min(132, 1680 / Math.max(1, len(top) * 0.62), 1240 / Math.max(1, len(bot) * 0.62)));
    const textFx = lifted ? '0 10px 44px rgba(0,0,0,.55)' : 'none';
    const renderWord = (w, i) => {
      const k = ramp(t, landAt(i) - s(0.05), s(0.26), easeOut);
      const isAcc = acc.has(i);
      return (
        <span key={i} style={{
          display: 'inline-block', opacity: k, filter: k < 1 ? `blur(${(1 - k) * 16}px)` : 'none',
          transform: `scale(${1 + (1 - k) * 0.18})`, color: isAcc ? c.accent : c.text,
          textShadow: isAcc && glowy ? theme.glow(c.accent) : textFx,
        }}>{w}</span>
      );
    };
    const line = {display: 'flex', columnGap: fs * 0.26, whiteSpace: 'nowrap', textTransform: 'uppercase', fontSize: fs, lineHeight: 1};
    return (
      <AbsoluteFill style={{opacity: bgIn * (1 - exit)}}>
        {background ? <Media src={background} /> : <SceneBackground theme={theme} />}
        {/* Soft scrims so the type reads on bright footage without card shadows. */}
        <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,.42) 0%, transparent 26%, transparent 70%, rgba(0,0,0,.42) 100%)'}} />
        <div style={font(theme, 'display', {...line, position: 'absolute', left: 0, width: 1920, top: 64, justifyContent: 'center'})}>
          {top.map((w, i) => renderWord(w, i))}
        </div>
        <div style={font(theme, 'display', {...line, position: 'absolute', left: 110, bottom: 70})}>
          {bot.map((w, j) => renderWord(w, top.length + j))}
        </div>
      </AbsoluteFill>
    );
  }

  // Block: left-aligned paragraph. Every word holds its space from the start,
  // so nothing reflows; each one goes hidden -> ghost -> ink.
  const W = 1260, H = 700;
  const fs = fitBlock(words, acc, W, H);
  return (
    <AbsoluteFill style={{opacity: bgIn * (1 - exit), filter: exit > 0 ? `blur(${exit * 6}px)` : 'none'}}>
      {background ? (
        <AbsoluteFill style={{filter: 'blur(16px) brightness(.38)', transform: 'scale(1.06)'}}><Media src={background} /></AbsoluteFill>
      ) : <SceneBackground theme={theme} />}
      <AbsoluteFill style={{justifyContent: 'center', paddingLeft: 160}}>
        <div style={font(theme, 'body', {width: W, fontSize: fs, lineHeight: 1.12, color: c.text, textWrap: 'balance'})}>
          {words.map((w, i) => {
            const at = landAt(i);
            const ghost = ramp(t, at - s(0.32), s(0.14));
            const ink = ramp(t, at, s(0.22), easeOut);
            const isAcc = acc.has(i);
            const op = ghost * 0.16 + ink * 0.84;
            return (
              <React.Fragment key={i}>
                {i > 0 && ' '}
                <span style={font(theme, isAcc ? 'display' : 'body', {
                  position: 'relative', display: 'inline-block', whiteSpace: 'nowrap',
                  opacity: clamp01(op), transform: `translateY(${(1 - ink) * 8}px)`,
                })}>
                  <span style={{opacity: isAcc ? 1 - ink : 1}}>{w}</span>
                  {isAcc && (
                    <span style={{position: 'absolute', left: 0, top: 0, color: c.accent, opacity: ink, textShadow: glowy ? theme.glow(c.accent) : 'none'}}>{w}</span>
                  )}
                </span>
              </React.Fragment>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <StatementBuild
      theme={theme}
      text="The hard part isn't the AI. It's knowing which work to hand it."
      accent="which work"
    />
  );
}
