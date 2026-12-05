import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOut, easeOutExpo, easeInOut, easeIn, clamp01, lerp, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderFace} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'quote-card',
  name: 'Quote Card',
  category: 'Cards & proof',
  kind: 'scene',
  purpose: 'Attributes a quote to a person: their portrait slides in with a name tag, the quote card opens out from behind it, a date stamps in and the words fade in one by one with the key phrase landing in the accent colour.',
  whenToUse: 'When you read out what someone said ("as she put it...", "the founder told me...") or a dated statement you want to slow down on. Time the clip to your read; set emphasis to the words you stress.',
  avoid: 'Quotes longer than about 180 characters (they scale down and clamp at five lines), more than one emphasised phrase, or portraits of real people without permission.',
  durationInFrames: 180,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'quote', type: 'string', default: "''", description: 'The quote, without quotation marks. Words fade in left to right.'},
    {name: 'emphasis', type: 'string', default: "''", description: 'Phrase inside quote (case-insensitive) shown in the accent colour.'},
    {name: 'name', type: 'string', default: "''", description: 'Name on the tag under the portrait.'},
    {name: 'role', type: 'string', default: "''", description: 'Role or company under the name (clamps to 2 lines).'},
    {name: 'date', type: 'string', default: "''", description: 'Date line stamped above the quote (e.g. "March 4, 2026").'},
    {name: 'source', type: 'string', default: "''", description: 'Small line at the foot of the card (e.g. "Podcast interview").'},
    {name: 'portrait', type: 'ReactNode | src', default: 'PlaceholderFace', description: 'Photo or clip of the speaker, cropped to a circle (square in square-cornered skins).'},
    {name: 'children', type: 'ReactNode | src', default: 'none', description: 'Optional backdrop footage, blurred and crushed dark behind the cards. Omit for the skin ground.'},
  ],
  sources: [
    {creator: 'Ali Abdaal', videoId: 'Y0-xv7bNVvU', t: '11:58', seconds: 718, note: 'Rounded portrait with a white name pill slides in from the left; the quote card wipes out from behind it; words fade in left to right about 0.15 s apart and accent words arrive in orange.'},
    {creator: 'ColdFusion', videoId: 'UWvObtGg6Rk', t: '0:02', seconds: 2, note: 'Source crushed to near black; a small coral date line appears first, then a serif quote builds word by word with a faint ghost of the next word appearing early.'},
  ],
};

// Mark which words fall inside the emphasised phrase.
function wordsWithEmphasis(quote, phrase) {
  const words = [];
  const re = /\S+/g;
  let m;
  while ((m = re.exec(quote))) words.push({w: m[0], s: m.index, e: m.index + m[0].length});
  const i = phrase ? quote.toLowerCase().indexOf(phrase.toLowerCase()) : -1;
  const j = i + (phrase || '').length;
  return words.map((x) => ({...x, em: i >= 0 && x.s < j && x.e > i}));
}

export default function QuoteCard({
  theme: th = 'studio', quote = '', emphasis = '', name = '', role = '', date = '', source = '', portrait, children = null,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const ts = useTimeScale(6);
  const {width: W, height: H} = useVideoConfig();
  const u = Math.min(W / 1920, H / 1080);
  const round = theme.radius.card > 0;

  // Timeline.
  const bgIn = ramp(t, 0, ts(0.5), easeInOut);
  const pIn = springAt(t, ts(0.05), {damping: 19, stiffness: 120, fps});
  const tagIn = springAt(t, ts(0.4), {damping: 14, stiffness: 170, fps});
  const wipe = ramp(t, ts(0.45), ts(0.65), easeOutExpo);
  const dateIn = ramp(t, ts(0.8), ts(0.35), easeOut);
  const markIn = springAt(t, ts(0.85), {damping: 12, stiffness: 160, fps});
  const outDur = Math.min(0.5, dur * 0.15);
  const out = ramp(t, dur - outDur, outDur, easeIn);

  const words = wordsWithEmphasis(quote, emphasis);
  const wStart = ts(1.1);
  const per = Math.max(0.05, Math.min(0.17, (dur * 0.62 - wStart) / Math.max(1, words.length)));
  const len = quote.length;
  const qfs = len > 160 ? 48 : len > 110 ? 58 : len > 60 ? 68 : 78;

  // Layout (1920x1080 design space).
  const P = 460;
  const pcx = 380;
  const pcy = 462;
  const cardL = 590;
  const cardT = 140;
  const cardW = 1190;
  const cardH = 650;

  return (
    <AbsoluteFill style={{backgroundColor: c.bg, overflow: 'hidden'}}>
      {children != null ? (
        <AbsoluteFill style={{filter: `blur(${bgIn * 14}px) brightness(${1 - bgIn * 0.78})`, transform: `scale(${1.04 + 0.03 * t / Math.max(dur, 0.1)})`}}>
          <Media src={children} />
        </AbsoluteFill>
      ) : <SceneBackground theme={theme} />}
      <AbsoluteFill style={{opacity: 1 - out, transform: `translateX(${-out * 30 * u}px)`}}>
        <div style={{position: 'absolute', left: (W - 1920 * u) / 2, top: (H - 1080 * u) / 2, width: 1920, height: 1080, transform: `scale(${u})`, transformOrigin: '0 0'}}>
          {/* Quote card, opening out from behind the portrait */}
          <div style={{
            position: 'absolute', left: cardL, top: cardT, width: cardW, height: cardH,
            clipPath: `inset(-80px ${(1 - wipe) * 100}% -80px -80px)`,
          }}>
            <div style={{
              position: 'absolute', inset: 0, borderRadius: theme.radius.card, boxShadow: theme.shadow,
              background: `linear-gradient(${c.surface}, ${c.surface}), ${c.bg2}`, border: `${theme.hairline}px solid ${c.line}`,
              transform: `translateX(${(1 - wipe) * -140}px)`,
            }}>
              <div style={{position: 'absolute', left: 130, right: 80, top: 58, bottom: 56, display: 'flex', flexDirection: 'column'}}>
                <div style={{display: 'flex', alignItems: 'flex-start', height: 70}}>
                  <svg width={100} height={68} viewBox="0 0 100 68" style={{
                    display: 'block', overflow: 'visible', transform: `scale(${Math.max(0, markIn)})`, transformOrigin: 'left top',
                    filter: theme.glow(c.accent) === 'none' ? 'none' : `drop-shadow(0 0 12px ${c.accent})`,
                  }}>
                    {[0, 54].map((x) => (
                      <path key={x} transform={`translate(${x} 0)`} d="M0 68V40C0 18 10 4 34 0l4 9C24 14 19 22 18 30h20v38z" fill={c.accent} />
                    ))}
                  </svg>
                  {date && (
                    <div style={font(theme, 'label', {
                      marginLeft: 'auto', fontSize: 24, color: c.accent, opacity: dateIn, paddingTop: 6,
                      transform: `translateY(${(1 - dateIn) * 10}px)`, whiteSpace: 'nowrap',
                    })}>{date}</div>
                  )}
                </div>
                <div style={font(theme, 'body', {
                  fontSize: qfs, lineHeight: 1.22, fontWeight: 600, color: c.text, marginTop: 34, letterSpacing: '-0.01em',
                  display: '-webkit-box', WebkitLineClamp: 5, WebkitBoxOrient: 'vertical', overflow: 'hidden',
                })}>
                  {words.map((x, k) => {
                    const at = wStart + k * per;
                    const a = ramp(t, at, 0.32, easeOut);
                    const ghost = ramp(t, at - 0.45, 0.2) * 0.16;
                    const o = a > 0 ? lerp(0.16, 1, a) : ghost;
                    return (
                      <React.Fragment key={k}>
                        <span style={{
                          display: 'inline-block', opacity: o, transform: `translateY(${(1 - a) * 10}px)`,
                          color: x.em ? c.accent : c.text, fontWeight: x.em ? 800 : 600,
                          textShadow: x.em ? theme.glow(c.accent) : 'none',
                        }}>{x.w}</span>{k < words.length - 1 ? ' ' : ''}
                      </React.Fragment>
                    );
                  })}
                </div>
                {source && (
                  <div style={font(theme, 'label', {
                    marginTop: 'auto', fontSize: 18, color: c.textMuted, opacity: ramp(t, wStart + words.length * per, 0.4),
                    display: 'flex', alignItems: 'center', gap: 14, whiteSpace: 'nowrap',
                  })}>
                    <div style={{width: 40, height: Math.max(2, theme.hairline * 2), background: c.accent}} />{source}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Portrait */}
          <div style={{
            position: 'absolute', left: pcx - P / 2, top: pcy - P / 2, width: P, height: P,
            opacity: clamp01(pIn * 2), transform: `translateX(${(1 - pIn) * -520}px) rotate(${(1 - pIn) * -6}deg)`,
          }}>
            <div style={{
              position: 'absolute', inset: 0, borderRadius: round ? '50%' : 0, overflow: 'hidden',
              border: `${round ? 8 : 0}px solid ${c.surface2}`, boxShadow: theme.shadow, background: c.surface2,
              outline: round ? 'none' : `${theme.hairline}px solid ${c.line}`,
            }}>
              <Media src={portrait === undefined ? <PlaceholderFace /> : portrait} />
            </div>
            {name && (
              <div style={{
                position: 'absolute', left: '50%', top: P - 34, transform: `translateX(-50%) scale(${Math.max(0, tagIn)})`,
                padding: '14px 30px', borderRadius: theme.radius.pill, background: c.text, color: c.bg, boxShadow: theme.shadow,
                ...font(theme, 'body', {fontSize: 32, fontWeight: 800, whiteSpace: 'nowrap', maxWidth: 560, overflow: 'hidden', textOverflow: 'ellipsis'}),
              }}>{name}</div>
            )}
            {role && (
              <div style={font(theme, 'body', {
                position: 'absolute', left: 10, right: 10, top: P + 46, textAlign: 'center', fontSize: 26, lineHeight: 1.3, color: c.textMuted,
                opacity: ramp(t, ts(0.6), ts(0.4)),
                display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
              })}>{role}</div>
            )}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <QuoteCard
      theme={theme}
      quote="We stopped hiring for the busywork. The agents do the first draft, and our people spend their day on the calls that actually move revenue."
      emphasis="the calls that actually move revenue"
      name="Dana Whitfield"
      role="COO, 40-person agency"
      date="March 4, 2026"
      source="Founder interview"
    />
  );
}
