import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, life} from '../../core/motion.js';
import {resolveTheme, font} from '../../themes/index.jsx';
import {PlaceholderScreen, PlaceholderFace} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'phrase-captions',
  name: 'Phrase Captions',
  category: 'Text & captions',
  kind: 'overlay',
  purpose: 'Sparse, word-timed emphasis captions: the spoken line appears 1 to 3 words at a time, each chunk snapping in on the word. Either an accent pill beside the face cam or minimal lowercase text.',
  whenToUse: 'During busy screen recordings where the voice carries the point and the viewer should not miss key words, or to subtitle audio that has no picture (a voice memo, a dictated prompt). Pill for emphasis, plain for quiet subtitles.',
  avoid: 'Full-length subtitles for a whole video, or stacking it with other captions. Never place it bottom-right (that corner belongs to the face cam).',
  durationInFrames: 150,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'words', type: '{text, start, end}[]', default: '[]', description: 'Word timings in seconds, local to the Sequence. Grouped into 1-3 word chunks (breaks on punctuation and pauses).'},
    {name: 'variant', type: "'pill' | 'plain'", default: "'pill'", description: "'pill' = accent pill; 'plain' = minimal lowercase text with a soft shadow."},
    {name: 'position', type: "'bottom-left' | 'bottom-center' | 'pip-left' | 'pip-right'", default: "'bottom-left'", description: "Where chunks sit. 'pip-left' / 'pip-right' hug the left / right edge of the face cam given in pip (needs pip). No bottom-right option by design."},
    {name: 'pip', type: '{x, y, w, h} | null', default: 'null', description: 'Face-cam PiP rectangle in px (1920x1080). Used to anchor pip-left / pip-right and, for the pill, to outline the cam in the accent while captions run.'},
    {name: 'pipRadius', type: 'number', default: 'theme.radius.card', description: 'Corner radius of the PiP outline, to match the face cam.'},
    {name: 'maxWords', type: 'number', default: '3', description: 'Most words per chunk (1-3).'},
  ],
  sources: [
    {creator: 'Riley Brown', videoId: 'bkPkPmwCaU0', t: '2:54', seconds: 174, note: 'Coral keyword pill beside the face cam, 1-3 words swapping on the spoken words; the cam gets a matching outline while it runs.'},
    {creator: 'Riley Brown', videoId: 'd9DXwtHdqgw', t: '4:06', seconds: 246, note: 'Small lowercase 2-3 word captions with a thin shadow next to the face cam, subtitling a dictated voice memo.'},
  ],
};

const PUNCT = /[.,!?;:]$/;

// Group word timings into short phrase chunks with a start/end window each.
export function chunkWords(words = [], maxWords = 3) {
  const max = Math.max(1, Math.min(3, maxWords));
  const groups = [];
  let cur = [];
  for (const w of words) {
    const prev = cur[cur.length - 1];
    const chars = cur.reduce((a, x) => a + x.text.length + 1, 0) + w.text.length;
    if (cur.length && (cur.length >= max || PUNCT.test(prev.text) || w.start - prev.end > 0.4 || chars > 24)) {
      groups.push(cur);
      cur = [];
    }
    cur.push(w);
  }
  if (cur.length) groups.push(cur);
  return groups.map((ws, i) => {
    const start = ws[0].start;
    const lastEnd = ws[ws.length - 1].end;
    const next = groups[i + 1];
    const end = next && next[0].start - lastEnd < 0.6 ? next[0].start : lastEnd + 0.2;
    return {text: ws.map((w) => w.text).join(' '), start, end};
  });
}

export default function PhraseCaptions({
  theme: th = 'studio', words = [], variant = 'pill', position = 'bottom-left', pip = null, pipRadius, maxWords = 3,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const chunks = React.useMemo(() => chunkWords(words, maxWords), [words, maxWords]);
  const pill = variant !== 'plain';
  const endAll = (ch) => Math.min(ch.end, dur);

  const idx = chunks.findIndex((ch) => t >= ch.start && t < endAll(ch));
  const ch = idx > -1 ? chunks[idx] : null;

  // Anchor. Never bottom-right: pip-left hugs the face cam's left edge instead.
  const margin = 96;
  const pos = (position === 'pip-left' || position === 'pip-right') && !pip ? 'bottom-left' : position;
  const bottom = pip && pos.startsWith('pip') ? 1080 - (pip.y + pip.h) : margin;
  const anchor = {
    'bottom-left': {left: margin, bottom, alignItems: 'flex-start'},
    'bottom-center': {left: 0, right: 0, bottom, alignItems: 'center'},
    'pip-left': pip && {right: 1920 - pip.x + 24, bottom, alignItems: 'flex-end'},
    'pip-right': pip && {left: pip.x + pip.w + 24, bottom, alignItems: 'flex-start'},
  }[pos] || {left: margin, bottom, alignItems: 'flex-start'};

  // Accent outline on the face cam while pill captions run.
  const ring = pill && pip ? Math.max(0, ...chunks.map((k) => life(t, k.start - 0.04, 0.08, endAll(k), 0.15))) : 0;

  let node = null;
  if (ch) {
    // Sample one frame ahead so the first frame of a chunk is already visible
    // (a direct swap never blinks to empty).
    const tt = t + 1 / fps;
    const pop = springAt(tt, ch.start, {damping: 16, stiffness: 340, fps});
    const swapped = idx > 0 && ch.start - chunks[idx - 1].end < 1e-3;
    const fadeIn = swapped ? 1 : ramp(tt, ch.start, 0.1);
    const hasNext = chunks[idx + 1] && chunks[idx + 1].start <= ch.end + 1e-3;
    const fadeOut = hasNext ? 0 : ramp(t, endAll(ch) - 0.12, 0.12);
    const o = fadeIn * (1 - fadeOut);
    const scale = (swapped ? 0.9 : 0.84) + (swapped ? 0.1 : 0.16) * pop;
    const style = pill
      ? font(theme, 'body', {
        fontSize: 50, fontWeight: 700, lineHeight: 1.15, color: c.onAccent, background: c.accent,
        padding: '10px 22px 12px', borderRadius: Math.min(theme.radius.pill, 14),
        boxShadow: theme.glow(c.accent) !== 'none' ? `0 0 24px ${c.accent}` : 'none',
      })
      : font(theme, 'body', {
        fontSize: 46, fontWeight: 600, lineHeight: 1.15, color: c.text, textTransform: 'lowercase', letterSpacing: '0',
        textShadow: '0 2px 10px rgba(0,0,0,.75), 0 0 3px rgba(0,0,0,.6)',
      });
    node = (
      <div key={idx} style={{
        ...style, maxWidth: 760, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
        opacity: o, transform: `scale(${scale})`,
        transformOrigin: anchor.alignItems === 'flex-end' ? 'right center' : anchor.alignItems === 'center' ? 'center' : 'left center',
      }}>{ch.text}</div>
    );
  }

  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {ring > 0 && (
        <div style={{
          position: 'absolute', left: pip.x, top: pip.y, width: pip.w, height: pip.h, boxSizing: 'border-box',
          border: `${Math.max(4, theme.hairline * 4)}px solid ${c.accent}`, borderRadius: pipRadius ?? theme.radius.card, opacity: ring,
        }} />
      )}
      <div style={{position: 'absolute', display: 'flex', flexDirection: 'column', ...anchor}}>{node}</div>
    </AbsoluteFill>
  );
}

// Evenly spaced sample timings for the Example.
const timed = (text, start, step = 0.27) =>
  text.split(' ').map((w, i) => ({text: w, start: start + i * step, end: start + i * step + step * 0.9}));

export function Example({theme}) {
  const tt = resolveTheme(theme);
  const pip = {x: 1560, y: 724, w: 320, h: 316};
  return (
    <AbsoluteFill>
      <PlaceholderScreen variant="app" />
      <div style={{position: 'absolute', left: pip.x, top: pip.y, width: pip.w, height: pip.h, borderRadius: tt.radius.card, overflow: 'hidden', boxShadow: tt.shadow}}>
        <PlaceholderFace />
      </div>
      <Sequence durationInFrames={75}>
        <PhraseCaptions theme={theme} variant="pill" pip={pip} words={timed('It runs in the background, so you just review it.', 0.15)} />
      </Sequence>
      <Sequence from={75} durationInFrames={75}>
        <PhraseCaptions theme={theme} variant="plain" position="bottom-center" words={timed('Draft a short plan then build the whole thing', 0.1, 0.25)} />
      </Sequence>
    </AbsoluteFill>
  );
}
