import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, ramp, easeOutExpo, easeInOut, easeIn, clamp01, prng, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'highlighter-sweep',
  name: 'Highlighter Sweep',
  category: 'Annotations',
  kind: 'wrapper',
  purpose: 'Shows a source excerpt as a paper card and sweeps a marker behind the exact phrase that proves the point. Phrases that wrap across lines are marked line by line, left to right, like a real highlighter.',
  whenToUse: 'When you read out or paraphrase a line from an article, doc, changelog or terms page ("they literally say..."). Put the words you say in highlights, in the order you say them. Use marks instead of text to sweep bars over a screenshot you already have on screen.',
  avoid: 'Highlighting more than two or three phrases per card, or excerpts longer than about six lines (they clamp). Not for headlines alone: use a title graphic.',
  durationInFrames: 165,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'source', type: 'string', default: "''", description: 'Small source line above the headline (publication or doc name).'},
    {name: 'headline', type: 'string', default: "''", description: 'Optional headline, clamps to 2 lines.'},
    {name: 'text', type: 'string', default: "''", description: 'Excerpt body, clamps to 6 lines. Leave empty to use marks mode.'},
    {name: 'highlights', type: 'Array<string | {text, at}>', default: '[]', description: 'Phrases (case-insensitive, found in headline or text) swept in order. at = start second; otherwise they follow one another.'},
    {name: 'bold', type: 'boolean', default: 'true', description: 'Thicken the highlighted words as the marker passes (no reflow).'},
    {name: 'paper', type: "'light' | 'dark'", default: "'light'", description: 'Light paper with dark ink, or a dark card in the skin surface colour.'},
    {name: 'edge', type: "'torn' | 'clean'", default: "'torn'", description: 'Torn paper bottom edge or a clean card.'},
    {name: 'marks', type: 'Array<{x, y, w, h, at?}>', default: '[]', description: 'Marks mode: marker bars in frame px (1920x1080) swept over the children, e.g. lines in a screenshot.'},
    {name: 'children', type: 'ReactNode | src', default: 'none', description: 'Footage. Card mode: blurred and dimmed behind the card (omit for the skin ground). Marks mode: shown sharp under the bars.'},
  ],
  sources: [
    {creator: 'Fireship', videoId: 'sPGzM3ktJVE', t: '2:54', seconds: 174, note: 'White article snippet on black; orange highlighter bars wipe left to right under chosen phrases, about 0.4 s each, one after another.'},
    {creator: 'PolyMatter', videoId: 'j2QEieIiiXg', t: '1:55', seconds: 115, note: 'Marker rectangles behind a phrase that wraps onto a second line inside a letter page; wipe about 0.4 s.'},
    {creator: 'How Money Works', videoId: 'FhVbxweMaWM', t: '16:38', seconds: 998, note: 'Torn-edge article card; yellow bars sweep across a wrapped phrase at reading pace, staggered per line, about 1 s after the card lands.'},
  ],
};

// Split text into plain and highlighted runs. Each phrase is matched once, in
// the order given, without overlapping earlier matches.
function segment(str, phrases) {
  const lower = str.toLowerCase();
  const hits = [];
  phrases.forEach((p, k) => {
    const q = (p.text || '').toLowerCase();
    if (!q) return;
    let from = 0;
    while (from <= lower.length) {
      const i = lower.indexOf(q, from);
      if (i < 0) return;
      const clash = hits.some((h) => i < h.end && i + q.length > h.start);
      if (!clash) { hits.push({start: i, end: i + q.length, k}); return; }
      from = i + 1;
    }
  });
  hits.sort((a, b) => a.start - b.start);
  const out = [];
  let pos = 0;
  hits.forEach((h) => {
    if (h.start > pos) out.push({s: str.slice(pos, h.start), k: -1});
    out.push({s: str.slice(h.start, h.end), k: h.k});
    pos = h.end;
  });
  if (pos < str.length) out.push({s: str.slice(pos), k: -1});
  return out;
}

// Normalise phrases and give each a start time and sweep duration.
function schedule(list, first, ts) {
  let cursor = first;
  return list.map((h) => {
    const p = typeof h === 'string' ? {text: h} : h || {};
    const len = (p.text || '').length || 24;
    const d = ts(Math.max(0.35, Math.min(1.4, len / 48)));
    const at = p.at != null ? p.at : cursor;
    cursor = at + d + ts(0.18);
    return {...p, at, d};
  });
}

function Run({seg, sched, t, theme, ink, mark, bold}) {
  if (seg.k < 0) return <span>{seg.s}</span>;
  const h = sched[seg.k];
  const p = clamp01((t - h.at) / h.d);
  const k = easeInOut(p);
  const thick = bold ? clamp01((p - 0.2) / 0.6) : 0;
  return (
    <span style={{
      backgroundImage: `linear-gradient(${mark}, ${mark})`, backgroundRepeat: 'no-repeat',
      backgroundSize: `${k * 100}% 88%`, backgroundPosition: '0 62%',
      color: ink, WebkitTextStroke: thick > 0 ? `${(thick * 0.045).toFixed(3)}em ${ink}` : undefined,
    }}>{seg.s}</span>
  );
}

// Jagged paper edge appended under the card.
function Torn({width, color, seed = 4}) {
  const r = prng(seed);
  const n = Math.round(width / 26);
  const pts = Array.from({length: n + 1}, (_, i) => `${(i / n) * width},${6 + r() * 18}`);
  return (
    <svg width={width} height={26} style={{display: 'block', position: 'relative', marginTop: -2}}>
      <polygon points={`0,0 ${width},0 ${pts.reverse().join(' ')}`} fill={color} />
    </svg>
  );
}

export default function HighlighterSweep({
  theme: th = 'studio', source = '', headline = '', text = '', highlights = [], bold = true,
  paper = 'light', edge = 'torn', marks = [], children,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const ts = useTimeScale(5.5);
  const {width: W, height: H} = useVideoConfig();
  const u = Math.min(W / 1920, H / 1080);
  const marksMode = !text && !headline && marks.length > 0;

  const out = ramp(t, dur - 0.45, 0.45, easeIn);
  const mark = `color-mix(in srgb, ${c.accent} ${paper === 'light' ? 46 : 52}%, transparent)`;

  if (marksMode) {
    const sched = schedule(marks.map((m) => ({text: 'x'.repeat(Math.round((m.w || 300) / 14)), at: m.at})), ts(0.35), ts);
    return (
      <AbsoluteFill style={{backgroundColor: c.bg, overflow: 'hidden'}}>
        {children ? <Media src={children} /> : <AbsoluteFill style={{background: c.bg2}} />}
        <AbsoluteFill style={{opacity: 1 - out}}>
          {marks.map((m, i) => {
            const p = easeInOut(clamp01((t - sched[i].at) / sched[i].d));
            return <div key={i} style={{position: 'absolute', left: m.x * u, top: m.y * u, width: m.w * u * p, height: m.h * u, background: mark, mixBlendMode: 'multiply'}} />;
          })}
        </AbsoluteFill>
      </AbsoluteFill>
    );
  }

  if (!text && !headline) {
    return <AbsoluteFill style={{backgroundColor: c.bg}}>{children ? <Media src={children} /> : <SceneBackground theme={theme} />}</AbsoluteFill>;
  }

  const light = paper === 'light';
  const paperBg = light ? c.text : c.surface;
  const ink = light ? c.bg : c.text;
  const sched = schedule(highlights, ts(1.05), ts);
  const len = text.length;
  const bodyFs = 40 * u * (len > 380 ? 0.8 : len > 280 ? 0.88 : 1);
  const cardW = Math.min(1260 * u, W * 0.7);

  const cardIn = ramp(t, ts(0.05), ts(0.75), easeOutExpo);
  const push = t / Math.max(dur, 0.1);
  const bgFocus = ramp(t, 0, ts(0.5), easeInOut);

  return (
    <AbsoluteFill style={{backgroundColor: c.bg, overflow: 'hidden'}}>
      {children ? (
        <AbsoluteFill style={{filter: `blur(${bgFocus * 12}px) brightness(${1 - bgFocus * 0.6})`, transform: `scale(${1 + bgFocus * 0.05})`}}>
          <Media src={children} />
        </AbsoluteFill>
      ) : <SceneBackground theme={theme} />}
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', opacity: 1 - out}}>
        <div style={{
          width: cardW, opacity: cardIn,
          transform: `translateY(${(1 - cardIn) * 70 * u - out * 20 * u}px) rotate(${-1.4 * (1 - cardIn) - 0.35}deg) scale(${(0.965 + 0.035 * cardIn) * (1 + 0.028 * push)})`,
          filter: cardIn < 1 ? `blur(${(1 - cardIn) * 6}px)` : 'none',
        }}>
          <div style={{
            position: 'relative', boxSizing: 'border-box', padding: `${54 * u}px ${68 * u}px ${edge === 'torn' ? 34 * u : 58 * u}px`,
            background: paperBg, color: ink, boxShadow: theme.shadow,
            border: light ? 'none' : `${theme.hairline}px solid ${c.line}`,
            borderRadius: edge === 'torn' ? `${theme.radius.card}px ${theme.radius.card}px 0 0` : theme.radius.card,
          }}>
            {source && (
              <div style={{display: 'flex', alignItems: 'center', gap: 14 * u, marginBottom: 26 * u}}>
                <div style={{width: 16 * u, height: 16 * u, background: c.accent, borderRadius: theme.radius.small > 0 ? 3 : 0}} />
                <div style={font(theme, 'label', {fontSize: 21 * u, color: ink, opacity: 0.62, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'})}>{source}</div>
              </div>
            )}
            {headline && (
              <div style={font(theme, 'display', {
                fontSize: 58 * u, lineHeight: 1.12, color: ink, marginBottom: text ? 26 * u : 0,
                display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
              })}>
                {segment(headline, sched).map((s, i) => <Run key={i} seg={s} sched={sched} t={t} theme={theme} ink={ink} mark={mark} bold={false} />)}
              </div>
            )}
            {text && (
              <div style={font(theme, 'body', {
                fontSize: bodyFs, lineHeight: 1.55, color: ink,
                display: '-webkit-box', WebkitLineClamp: 6, WebkitBoxOrient: 'vertical', overflow: 'hidden',
              })}>
                {segment(text, sched).map((s, i) => (
                  s.k < 0
                    ? <span key={i} style={{opacity: 0.78}}>{s.s}</span>
                    : <Run key={i} seg={s} sched={sched} t={t} theme={theme} ink={ink} mark={mark} bold={bold} />
                ))}
              </div>
            )}
          </div>
          {edge === 'torn' && <Torn width={cardW} color={paperBg} />}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <HighlighterSweep
      theme={theme}
      source="The Ops Ledger"
      headline="Small teams are handing their back office to agents"
      text="In a survey of 400 founders, most said their first automation was boring on purpose. Nearly half now run invoicing, refunds and weekly reporting without a human touching the workflow, and they say the time saved went straight back into sales."
      highlights={['run invoicing, refunds and weekly reporting without a human touching the workflow']}
    >
      <PlaceholderScreen variant="doc" />
    </HighlighterSweep>
  );
}
