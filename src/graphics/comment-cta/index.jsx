import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOut, easeIn, easeInOut, clamp01, useTimeScale} from '../../core/motion.js';
import {resolveTheme, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderFace} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'comment-cta',
  name: 'Comment CTA',
  category: 'Cards & proof',
  kind: 'overlay',
  purpose: 'Turns "comment the word and I will send it to you" into something the viewer can see. A comment box pops in, the keyword types itself into it and the send button keeps pulsing.',
  whenToUse: 'On a comment-to-DM call to action ("comment PROMPTS and I will DM you the pack"), in the hook or right after you show the thing you are giving away. Pass several keywords to swap between offers.',
  avoid: 'Long keywords (one word works best), or more than one CTA in a minute. Keep it in the left half: never the lower-right corner where the face cam sits.',
  durationInFrames: 150,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'lead', type: 'string', default: "'Comment the word'", description: 'Small line above the comment box.'},
    {name: 'keyword', type: 'string | string[]', default: "'PROMPTS'", description: 'The word to comment. An array swaps between words with a vertical slide.'},
    {name: 'trail', type: 'string', default: "''", description: 'Line under the box: what they get (a few words).'},
    {name: 'position', type: "'bottom-left' | 'left' | 'top-left'", default: "'bottom-left'", description: 'Where the card docks. All options stay out of the lower-right quarter.'},
    {name: 'swapEvery', type: 'number', default: '1.6', description: 'Seconds each keyword holds when keyword is an array.'},
    {name: 'children', type: 'ReactNode | src', default: 'none', description: 'Optional footage under the card. Omit to use as a pure overlay.'},
  ],
  sources: [
    {creator: 'Ali Abdaal', videoId: 'vghv2DLGvVg', t: '7:54', seconds: 474, note: 'Rounded card: "Comment the word", the keyword large in accent quotes, "to get the link" small underneath. Pops from 0.9 scale with a fade; the keyword swaps between two values with a vertical cross-fade; exits with a fade down.'},
  ],
};

const DESIGN = 5;

function SendIcon({color, size}) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <path d="M3.5 11.2L20 4l-6.8 16.5-2.6-6.7z" fill={color} />
      <path d="M10.6 13.8L20 4" stroke="rgba(0,0,0,.25)" strokeWidth="1.4" />
    </svg>
  );
}

export default function CommentCta({
  theme: th = 'studio', lead = 'Comment the word', keyword = 'PROMPTS', trail = '', position = 'bottom-left', swapEvery = 1.6, children,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const S = useTimeScale(DESIGN);
  const words = (Array.isArray(keyword) ? keyword : [keyword]).filter(Boolean);
  const wordsN = Math.max(1, words.length);

  // Layout (1920x1080). The card never crosses x = 940, so the lower-right quarter stays clear.
  const W = 820;
  const fieldH = 132;
  const H = 96 + fieldH + (trail ? 84 : 34);
  const left = 96;
  const top = position === 'top-left' ? 96 : position === 'left' ? (1080 - H) / 2 : 1080 - 96 - H;

  // Motion.
  const pop = springAt(t, S(0.05), {damping: 14, stiffness: 200, fps});
  const leadIn = ramp(t, S(0.2), S(0.35));
  const typeAt = S(0.45);
  const typeDur = S(Math.min(0.75, 0.12 + (words[0] || '').length * 0.07));
  const typed = clamp01((t - typeAt) / typeDur);
  const typedAt = typeAt + typeDur;
  const trailIn = ramp(t, typedAt + S(0.05), S(0.35));
  const out = ramp(t, dur - S(0.4), S(0.38), easeIn);

  // Keyword swaps (after the first one has been typed).
  const swapStart = typedAt + S(0.6);
  const sw = swapEvery > 0 && wordsN > 1 ? Math.max(0, (t - swapStart) / swapEvery) : 0;
  const idx = Math.floor(sw);
  const swapK = easeInOut(clamp01((sw - idx) / Math.min(1, S(0.35) / swapEvery)));
  const curWord = words[idx % wordsN] || '';
  const prevWord = idx > 0 ? words[(idx - 1) % wordsN] : null;

  // Send pulse: repeats once the word is in.
  const pulsePeriod = 1.1;
  const pt = t - typedAt;
  const pulsePh = pt > 0 ? (pt % pulsePeriod) / pulsePeriod : -1;
  const press = pulsePh >= 0 ? Math.sin(Math.PI * clamp01(pulsePh / 0.25)) : 0;
  const ring = pulsePh >= 0 ? easeOut(clamp01(pulsePh / 0.7)) : 0;

  const fieldTextW = W - 48 - 96 - 72 - 60;
  const longest = Math.max(...words.map((w) => w.length), 1);
  const kwFs = Math.min(72, fieldTextW / ((longest + 2) * 0.64));
  const shown = idx === 0 && sw === 0 ? curWord.slice(0, Math.round(curWord.length * typed)) : curWord;
  const caretOn = typed < 1 || Math.floor(t * 2.2) % 2 === 0;
  const round = theme.radius.pill > 10;
  const neon = theme.glow(c.accent) !== 'none';
  const kwStyle = font(theme, 'display', {fontSize: kwFs, color: neon ? c.text : c.accent, lineHeight: 1, whiteSpace: 'nowrap', textShadow: theme.glow(c.accent), textTransform: 'none'});

  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {children ? <Media src={children} /> : null}
      {/* Soft scrim so the card reads on bright footage. */}
      <AbsoluteFill style={{
        background: `radial-gradient(ellipse 900px 560px at ${left + W * 0.45}px ${top + H / 2}px, rgba(0,0,0,.38), transparent 70%)`,
        opacity: clamp01(pop) * (1 - out),
      }} />
      <div style={{
        position: 'absolute', left, top, width: W, height: H,
        opacity: clamp01(pop * 1.8) * (1 - out),
        transform: `translateY(${out * 24 + (1 - clamp01(pop)) * 20}px) scale(${0.9 + 0.1 * pop})`, transformOrigin: '30% 100%',
        borderRadius: theme.radius.card * 1.2, background: c.surface, border: `${theme.hairline}px solid ${c.line}`,
        boxShadow: theme.shadow, backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)',
      }}>
        {/* Lead */}
        <div style={{position: 'absolute', left: 40, top: 34, display: 'flex', alignItems: 'center', gap: 14, opacity: leadIn, transform: `translateY(${(1 - leadIn) * 8}px)`}}>
          <svg width={30} height={30} viewBox="0 0 24 24">
            <path d="M4 5.5h16v10H10l-4.5 4v-4H4z" fill="none" stroke={c.accent} strokeWidth="2.2" strokeLinejoin="round" />
          </svg>
          <div style={font(theme, 'label', {fontSize: 22, color: c.textMuted, whiteSpace: 'nowrap', maxWidth: W - 140, overflow: 'hidden', textOverflow: 'ellipsis'})}>{lead}</div>
        </div>

        {/* Comment box */}
        <div style={{
          position: 'absolute', left: 24, right: 24, top: 86, height: fieldH, borderRadius: round ? fieldH / 2 : theme.radius.small,
          background: c.bg2, border: `${theme.hairline * 2}px solid ${typed > 0 && typed < 1 ? c.accent : c.line}`,
          display: 'flex', alignItems: 'center', gap: 22, padding: '0 22px 0 26px',
        }}>
          <div style={{width: 72, height: 72, flex: 'none', borderRadius: round ? '50%' : theme.radius.small, background: c.tints[1 % c.tints.length], display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <svg width={40} height={40} viewBox="0 0 24 24"><circle cx="12" cy="9" r="4.2" fill={c.bg} opacity=".7" /><path d="M4.5 20.5c1.2-3.6 4-5.4 7.5-5.4s6.3 1.8 7.5 5.4" fill={c.bg} opacity=".7" /></svg>
          </div>
          <div style={{position: 'relative', flex: 1, height: fieldH, overflow: 'hidden'}}>
            {prevWord != null && swapK < 1 ? (
              <div style={{position: 'absolute', left: 0, top: 0, height: fieldH, display: 'flex', alignItems: 'center', opacity: 1 - swapK, transform: `translateY(${-swapK * fieldH * 0.6}px)`}}>
                <div style={kwStyle}>“{prevWord}”</div>
              </div>
            ) : null}
            <div style={{
              position: 'absolute', left: 0, top: 0, height: fieldH, display: 'flex', alignItems: 'center',
              opacity: prevWord != null ? swapK : typed > 0 ? 1 : 0, transform: prevWord != null ? `translateY(${(1 - swapK) * fieldH * 0.6}px)` : 'none',
            }}>
              <div style={kwStyle}>“{shown}{typed >= 1 || prevWord != null ? '”' : ''}</div>
              {typed < 1 && caretOn && typed > 0 ? <div style={{width: 4, height: kwFs * 0.9, marginLeft: 4, background: c.accent}} /> : null}
            </div>
            {typed <= 0 ? (
              <div style={font(theme, 'body', {position: 'absolute', left: 0, top: 0, height: fieldH, display: 'flex', alignItems: 'center', fontSize: 30, color: c.textDim, whiteSpace: 'nowrap'})}>Add a comment...</div>
            ) : null}
          </div>
          <div style={{position: 'relative', width: 84, height: 84, flex: 'none'}}>
            {ring > 0 && ring < 1 ? (
              <div style={{position: 'absolute', left: '50%', top: '50%', width: 84 + ring * 70, height: 84 + ring * 70, transform: 'translate(-50%,-50%)', borderRadius: round ? '50%' : theme.radius.pill, border: `3px solid ${c.accent}`, opacity: 1 - ring}} />
            ) : null}
            <div style={{
              position: 'absolute', inset: 0, borderRadius: round ? '50%' : theme.radius.pill, background: typed >= 1 ? c.accent : c.surface2,
              display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${1 + press * 0.14})`,
              boxShadow: typed >= 1 && theme.glow(c.accent) !== 'none' ? `0 0 ${14 + press * 20}px ${c.accent}` : 'none',
            }}>
              <SendIcon color={typed >= 1 ? c.onAccent : c.textMuted} size={40} />
            </div>
          </div>
        </div>

        {/* Trail */}
        {trail ? (
          <div style={font(theme, 'body', {
            position: 'absolute', left: 40, right: 40, top: 86 + fieldH + 24, fontSize: 32, color: c.text, fontWeight: 600,
            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', opacity: trailIn, transform: `translateY(${(1 - trailIn) * 10}px)`,
          })}>{trail}</div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <AbsoluteFill>
      <PlaceholderFace />
      <CommentCta theme={theme} lead="Comment the word" keyword="PROMPTS" trail="and I'll DM you the prompt pack" />
    </AbsoluteFill>
  );
}
