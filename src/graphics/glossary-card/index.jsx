import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOutExpo, easeIn, easeInOut, clamp01, useTimeScale} from '../../core/motion.js';
import {resolveTheme, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderFace} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'glossary-card',
  name: 'Glossary Card',
  category: 'Cards & proof',
  kind: 'overlay',
  purpose: 'Defines a piece of jargon without stopping the talk. A dictionary-style card (term, type, one-line definition) slides up beside the speaker, holds, and leaves.',
  whenToUse: 'The first time you use a term a beginner might not know: ROAS, ACOS, MCP, RAG, ASIN, an agent. Put it on the word, hold it while you keep talking, and do not read it out.',
  avoid: 'Definitions longer than two short lines (they clamp at three), or more than one card at a time. Never in the lower-right quarter where the face cam sits.',
  durationInFrames: 180,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'term', type: 'string', default: "'ROAS'", description: 'The word being defined.'},
    {name: 'kind', type: 'string', default: "''", description: 'Small line after the term: word type, phonetic or expansion ("noun · return on ad spend").'},
    {name: 'definition', type: 'string', default: "''", description: 'One or two sentences in plain words. Clamps to 3 lines; long text scales down.'},
    {name: 'emphasis', type: 'string', default: "''", description: 'Phrase inside the definition coloured with the accent.'},
    {name: 'eyebrow', type: 'string', default: "'Definition'", description: 'Micro label at the top of the card.'},
    {name: 'position', type: "'bottom-left' | 'left' | 'top-left'", default: "'bottom-left'", description: 'Where the card docks. All options stay out of the lower-right quarter.'},
    {name: 'children', type: 'ReactNode | src', default: 'none', description: 'Optional footage under the card. Omit to use as a pure overlay.'},
  ],
  sources: [
    {creator: 'Alex Hormozi', videoId: 'pwZJcLZc3_Y', t: '2:42', seconds: 162, note: 'Rounded definition card docked low-left over a soft scrim: tiny blue square + DEFINITION eyebrow, the term, then a two-line definition. A small marker pops first, the blank card slides up, then the text fades in; holds 4 to 6 s and fades out.'},
  ],
};

const DESIGN = 6;

function withEmphasis(text, phrase, color) {
  if (!phrase) return text;
  const i = text.toLowerCase().indexOf(phrase.toLowerCase());
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      <span style={{color, fontWeight: 700}}>{text.slice(i, i + phrase.length)}</span>
      {text.slice(i + phrase.length)}
    </>
  );
}

export default function GlossaryCard({
  theme: th = 'studio', term = 'ROAS', kind = '', definition = '', emphasis = '', eyebrow = 'Definition', position = 'bottom-left', children,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const S = useTimeScale(DESIGN);

  // Layout: card spans x 96..936, so the lower-right quarter stays clear.
  const W = 840;
  const left = 96;
  const pad = 44;
  const termFs = Math.min(76, (W - pad * 2) / (Math.max(1, term.length) * 0.62));
  const defFs = definition.length > 150 ? 28 : definition.length > 100 ? 31 : 34;
  const anchor = position === 'top-left' ? {top: 96} : position === 'left' ? {top: '50%'} : {bottom: 96};
  const centerY = position === 'left' ? 'translateY(-50%) ' : '';

  // Motion: marker pops, card slides up, then text in order.
  const mark = springAt(t, S(0.02), {damping: 11, stiffness: 260, fps});
  const card = easeOutExpo(clamp01((t - S(0.12)) / S(0.5)));
  const line = ramp(t, S(0.3), S(0.5), easeInOut);
  const tIn = (at) => ramp(t, S(at), S(0.32));
  const out = ramp(t, dur - S(0.42), S(0.4), easeIn);
  const rise = (k) => `translateY(${(1 - k) * 12}px)`;

  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {children ? <Media src={children} /> : null}
      <AbsoluteFill style={{
        background: position === 'top-left'
          ? 'radial-gradient(ellipse 1100px 620px at 0% 0%, rgba(0,0,0,.5), transparent 70%)'
          : position === 'left'
            ? 'radial-gradient(ellipse 1000px 760px at 0% 50%, rgba(0,0,0,.5), transparent 70%)'
            : 'radial-gradient(ellipse 1100px 620px at 0% 100%, rgba(0,0,0,.5), transparent 70%)',
        opacity: card * (1 - out),
      }} />
      <div style={{position: 'absolute', left, width: W, ...anchor, transform: `${centerY}translateY(${(1 - card) * 46 + out * 26}px)`, opacity: (1 - out)}}>
        {/* Marker that pops just before the card. */}
        <div style={{
          position: 'absolute', left: -14, top: -14, width: 28, height: 28, zIndex: 2,
          borderRadius: theme.radius.small > 0 ? 6 : 0, background: c.accent, transform: `scale(${mark}) rotate(${(1 - clamp01(mark)) * 45}deg)`,
          boxShadow: theme.glow(c.accent) === 'none' ? 'none' : `0 0 16px ${c.accent}`,
        }} />
        <div style={{
          position: 'relative', borderRadius: theme.radius.card, background: c.surface, border: `${theme.hairline}px solid ${c.line}`,
          boxShadow: theme.shadow, backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)', overflow: 'hidden',
          padding: `${pad - 6}px ${pad}px ${pad}px ${pad + 8}px`, opacity: clamp01(card * 1.6),
        }}>
          {/* Accent rule drawing down the left edge. */}
          <div style={{position: 'absolute', left: 0, top: 0, width: 6, height: `${line * 100}%`, background: c.accent}} />
          <div style={font(theme, 'label', {fontSize: 18, color: c.textMuted, opacity: tIn(0.28), transform: rise(tIn(0.28)), whiteSpace: 'nowrap'})}>{eyebrow}</div>
          <div style={{display: 'flex', alignItems: 'baseline', gap: 22, marginTop: 14, flexWrap: 'nowrap', minWidth: 0}}>
            <div style={font(theme, 'display', {fontSize: termFs, color: c.text, lineHeight: 1.05, whiteSpace: 'nowrap', flex: 'none', opacity: tIn(0.36), transform: rise(tIn(0.36))})}>{term}</div>
          </div>
          {kind ? (
            <div style={font(theme, 'body', {fontSize: 26, color: c.textMuted, marginTop: 10, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', opacity: tIn(0.46), transform: rise(tIn(0.46)), fontStyle: 'italic'})}>{kind}</div>
          ) : null}
          {definition ? (
            <>
              <div style={{height: theme.hairline, background: c.line, marginTop: 24, marginBottom: 22, width: `${line * 100}%`}} />
              <div style={font(theme, 'body', {
                fontSize: defFs, lineHeight: 1.36, color: c.text, opacity: tIn(0.56), transform: rise(tIn(0.56)),
                display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden',
              })}>{withEmphasis(definition, emphasis, c.accent)}</div>
            </>
          ) : null}
        </div>
      </div>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <AbsoluteFill>
      <PlaceholderFace />
      <GlossaryCard
        theme={theme}
        term="ROAS"
        kind="noun · return on ad spend"
        definition="Revenue you earn for every $1 you put into ads. A 4x ROAS means $4 back."
        emphasis="every $1"
      />
    </AbsoluteFill>
  );
}
