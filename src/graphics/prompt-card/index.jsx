import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOut, easeOutExpo, easeInOut, easeIn, clamp01, lerp, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';

export const meta = {
  slug: 'prompt-card',
  name: 'Prompt Card',
  category: 'Cards & proof',
  kind: 'scene',
  purpose: 'Shows "the prompt you run" as a clean product-style input card: an optional file chip docks in, the prompt types itself out inside a slowly turning glow border, then the send button pulses and a copy chip flips to Copied.',
  whenToUse: 'When you hand the viewer a prompt or instruction to reuse ("here is the exact prompt", "paste this in"). Use file when the prompt runs against a document, tags for two or three short qualities of the prompt.',
  avoid: 'Prompts longer than about 280 characters (they clamp at five lines): show the key instruction and link the full prompt. Real product names or logos in the chip labels.',
  durationInFrames: 180,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'prompt', type: 'string', default: "''", description: 'The prompt text, typed in character by character. Scales down when long, clamps to 5 lines.'},
    {name: 'title', type: 'string', default: "''", description: 'Heading above the card (1 to 3 words, e.g. "The prompt").'},
    {name: 'file', type: '{name, meta} | null', default: 'null', description: 'Optional attached file chip that docks into the card (e.g. {name: "Weekly sales.csv", meta: "1,240 rows"}).'},
    {name: 'tags', type: 'string[]', default: '[]', description: 'Up to 3 short floating chips beside the heading (1 to 2 words each).'},
    {name: 'placeholder', type: 'string', default: "'Ask anything'", description: 'Greyed text shown before the prompt starts typing.'},
    {name: 'copyLabel', type: 'string', default: "'Copy prompt'", description: 'Label of the copy chip; flips to "Copied" near the end. Empty string hides it.'},
  ],
  sources: [
    {creator: 'Ali Abdaal', videoId: 'Y0-xv7bNVvU', t: '0:14', seconds: 14, note: 'Chat-input card rises in with a slight scale, a file chip docks into it, a soft rainbow gradient glow moves around the border as the prompt types; tag chips float above with a small drift; send button bottom right.'},
  ],
};

function Icon({name, size, color, stroke = 2.2}) {
  const p = {fill: 'none', stroke: color, strokeWidth: stroke, strokeLinecap: 'round', strokeLinejoin: 'round'};
  const g = {
    doc: <><path d="M7 3h7l5 5v13H7z" {...p} /><path d="M14 3v5h5M10 13h6M10 17h6" {...p} /></>,
    copy: <><rect x="8" y="8" width="12" height="12" rx="2" {...p} /><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" {...p} /></>,
    check: <path d="M5 12.5l4.5 4.5L19 7" {...p} />,
    up: <path d="M12 19V5M6 11l6-6 6 6" {...p} />,
    plus: <path d="M12 5v14M5 12h14" {...p} />,
    spark: <path d="M12 3l1.8 5.4L19 10l-5.2 1.6L12 17l-1.8-5.4L5 10l5.2-1.6z" {...p} />,
  }[name];
  return <svg width={size} height={size} viewBox="0 0 24 24" style={{display: 'block', flex: 'none'}}>{g}</svg>;
}

export default function PromptCard({
  theme: th = 'studio', prompt = '', title = '', file = null, tags = [], placeholder = 'Ask anything', copyLabel = 'Copy prompt',
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const ts = useTimeScale(6);
  const {width: W, height: H} = useVideoConfig();
  const u = Math.min(W / 1920, H / 1080);
  const flat = theme.shadow === 'none';
  const tints = c.tints && c.tints.length ? c.tints : [c.surface2];
  const tagList = (tags || []).slice(0, 3);

  // Timeline.
  const cardIn = springAt(t, ts(0.1), {damping: 20, stiffness: 120, fps});
  const titleIn = ramp(t, ts(0.05), ts(0.5), easeOutExpo);
  const fileIn = springAt(t, ts(0.55), {damping: 15, stiffness: 150, fps});
  const typeAt = file ? ts(1.0) : ts(0.75);
  const typeEnd = Math.max(typeAt + 0.4, Math.min(typeAt + prompt.length / 55, dur - 2));
  const typed = Math.round(prompt.length * ramp(t, typeAt, typeEnd - typeAt, (x) => clamp01(x)));
  const done = t >= typeEnd;
  const sendPulse = ramp(t, typeEnd + 0.1, 0.6, easeOut);
  const copyAt = Math.min(dur - 0.9, typeEnd + 0.55);
  const press = t >= copyAt ? Math.sin(clamp01((t - copyAt) / 0.22) * Math.PI) : 0;
  const copied = t >= copyAt + 0.11;
  const out = ramp(t, dur - 0.45, 0.45, easeIn);
  const angle = 40 + t * 70;

  // Layout (1920x1080 design space).
  const cardW = 1400;
  const cardX = (1920 - cardW) / 2;
  const cardY = 330;
  const len = prompt.length;
  const fs = len > 220 ? 40 : len > 150 ? 44 : 50;
  const caretOn = !done || Math.floor(t * 2.2) % 2 === 0;
  const ringStops = flat
    ? [c.line, c.line, c.accent, c.line, c.line]
    : [c.accent, c.accent2, tints[2 % tints.length], tints[5 % tints.length], c.accent];
  const ring = `conic-gradient(from ${angle}deg, ${ringStops.join(', ')})`;
  const R = theme.radius.card;
  const bw = flat ? 2 : 3;

  return (
    <AbsoluteFill style={{backgroundColor: c.bg, overflow: 'hidden'}}>
      <SceneBackground theme={theme} />
      <AbsoluteFill style={{opacity: 1 - out, transform: `translateY(${out * 18 * u}px)`}}>
        <div style={{position: 'absolute', left: (W - 1920 * u) / 2, top: (H - 1080 * u) / 2, width: 1920, height: 1080, transform: `scale(${u})`, transformOrigin: '0 0'}}>
          {/* Heading + floating tags */}
          <div style={{position: 'absolute', left: cardX, top: 140, width: cardW, display: 'flex', alignItems: 'center', gap: 22}}>
            {title && (
              <div style={font(theme, 'display', {
                fontSize: 84, lineHeight: 1, color: c.text, opacity: titleIn, transform: `translateY(${(1 - titleIn) * 20}px)`,
                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 760, marginRight: 18, paddingBottom: 6,
              })}>{title}</div>
            )}
            {tagList.map((tag, i) => {
              const k = ramp(t, ts(0.35 + i * 0.15), ts(0.45), easeOutExpo);
              const drift = Math.sin(t * 1.3 + i * 1.9) * 5;
              return (
                <div key={i} style={{
                  display: 'flex', alignItems: 'center', gap: 10, padding: '12px 22px', borderRadius: theme.radius.pill,
                  background: tints[(i * 3 + 1) % tints.length], color: c.bg, opacity: k,
                  transform: `translateY(${(1 - k) * 16 + drift}px)`, boxShadow: theme.shadow,
                  ...font(theme, 'body', {fontSize: 30, fontWeight: 700, whiteSpace: 'nowrap'}),
                }}>
                  <Icon name={i === 0 ? 'check' : 'spark'} size={26} color={c.bg} stroke={2.6} />{tag}
                </div>
              );
            })}
          </div>

          {/* Copy chip */}
          {copyLabel && (
            <div style={{
              position: 'absolute', left: cardX + cardW, top: 258, transform: `translate(-100%, 0) scale(${(1 - press * 0.08) * lerp(0.9, 1, ramp(t, ts(0.6), ts(0.4)))})`,
              opacity: ramp(t, ts(0.6), ts(0.4)), transformOrigin: 'right center',
              display: 'flex', alignItems: 'center', gap: 10, padding: '10px 18px', borderRadius: theme.radius.pill,
              background: copied ? c.positive : c.surface2, color: copied ? c.bg : c.textMuted,
              border: `${theme.hairline}px solid ${copied ? c.positive : c.line}`,
              ...font(theme, 'body', {fontSize: 25, fontWeight: 700, whiteSpace: 'nowrap'}),
            }}>
              <Icon name={copied ? 'check' : 'copy'} size={24} color={copied ? c.bg : c.textMuted} stroke={2.4} />
              {copied ? 'Copied' : copyLabel}
            </div>
          )}

          {/* Card */}
          <div style={{
            position: 'absolute', left: cardX, top: cardY, width: cardW,
            opacity: clamp01(cardIn * 2), transform: `translateY(${(1 - cardIn) * 60}px) scale(${lerp(0.95, 1, cardIn)})`,
          }}>
            {!flat && (
              <div style={{position: 'absolute', inset: -bw, borderRadius: R + bw, background: ring, filter: 'blur(26px)', opacity: 0.55 + 0.15 * Math.sin(t * 2)}} />
            )}
            <div style={{position: 'relative', padding: bw, borderRadius: R + bw, background: ring}}>
              <div style={{
                position: 'relative', borderRadius: R, background: `linear-gradient(${c.surface}, ${c.surface}), ${c.bg}`,
                padding: '36px 44px 30px', display: 'flex', flexDirection: 'column', gap: 24, boxShadow: theme.shadow,
              }}>
                {file && (
                  <div style={{
                    alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: 16, padding: '14px 26px 14px 14px',
                    borderRadius: theme.radius.small, background: c.surface2, border: `${theme.hairline}px solid ${c.line}`,
                    opacity: clamp01(fileIn * 2), transform: `translateY(${(1 - fileIn) * -70}px) scale(${lerp(0.85, 1, clamp01(fileIn))})`, transformOrigin: 'left center',
                    maxWidth: 700,
                  }}>
                    <div style={{width: 58, height: 58, borderRadius: theme.radius.small, background: tints[0], display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none'}}>
                      <Icon name="doc" size={32} color={c.bg} stroke={2} />
                    </div>
                    <div style={{minWidth: 0}}>
                      <div style={font(theme, 'body', {fontSize: 26, fontWeight: 700, color: c.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'})}>{file.name}</div>
                      {file.meta && <div style={font(theme, 'body', {fontSize: 20, color: c.textMuted, marginTop: 3, whiteSpace: 'nowrap'})}>{file.meta}</div>}
                    </div>
                  </div>
                )}
                <div style={font(theme, 'body', {
                  fontSize: fs, lineHeight: 1.36, color: c.text, minHeight: fs * 1.36 * 3,
                  display: '-webkit-box', WebkitLineClamp: 5, WebkitBoxOrient: 'vertical', overflow: 'hidden',
                })}>
                  {typed === 0 ? (
                    <span style={{color: c.textDim}}>
                      <span style={{display: 'inline-block', width: 3, height: fs * 1.05, background: c.accent, verticalAlign: 'text-bottom', marginRight: 4, opacity: caretOn ? 1 : 0}} />
                      {placeholder}
                    </span>
                  ) : (
                    <>
                      {prompt.slice(0, typed)}
                      <span style={{display: 'inline-block', width: 3, height: fs * 1.05, background: c.accent, verticalAlign: 'text-bottom', marginLeft: 3, opacity: caretOn ? 1 : 0}} />
                    </>
                  )}
                </div>
                <div style={{display: 'flex', alignItems: 'center', gap: 14}}>
                  <div style={{width: 52, height: 52, borderRadius: theme.radius.pill, border: `${theme.hairline * 1.5}px solid ${c.line}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                    <Icon name="plus" size={26} color={c.textMuted} />
                  </div>
                  <div style={{marginLeft: 'auto', position: 'relative', width: 60, height: 60}}>
                    {sendPulse > 0 && sendPulse < 1 && (
                      <div style={{position: 'absolute', inset: 0, borderRadius: theme.radius.pill, border: `3px solid ${c.accent}`, transform: `scale(${1 + sendPulse * 0.9})`, opacity: 1 - sendPulse}} />
                    )}
                    <div style={{
                      position: 'absolute', inset: 0, borderRadius: theme.radius.pill, background: done ? c.accent : c.surface2,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      transform: `scale(${1 + Math.sin(sendPulse * Math.PI) * 0.1})`,
                    }}>
                      <Icon name="up" size={30} color={done ? c.onAccent : c.textMuted} stroke={2.6} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <PromptCard
      theme={theme}
      title="The prompt"
      tags={['Tested', 'Runs daily']}
      file={{name: 'Weekly support tickets.csv', meta: '1,240 rows'}}
      prompt="Group these tickets by root cause, rank the top five by volume, and draft one reply template for each that a new hire could send without editing."
    />
  );
}
