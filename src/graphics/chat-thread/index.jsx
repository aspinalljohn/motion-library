import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOut, easeInOut, clamp01} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';

export const meta = {
  slug: 'chat-thread',
  name: 'Chat Thread',
  category: 'Cards & proof',
  kind: 'scene',
  purpose: 'Plays a conversation as a DM window. Their messages arrive after typing dots, yours type into the composer and send, and the thread scrolls so the newest message sits above the input bar.',
  whenToUse: 'When you act out a sales objection and your answer, show what an automated DM sequence looks like to the customer, or quote a real exchange with a lead. Tag the beats ("Objection", "Reframe") when you teach the pattern.',
  avoid: 'More than about six messages per beat, or long paragraphs: keep each bubble to one or two lines. Use invented names, never a real customer without permission.',
  durationInFrames: 240,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'messages', type: "{from: 'them' | 'me', text, tag?, at?}[]", default: '[]', description: 'Turns in order. tag is a small chip above the bubble (1 to 2 words). at forces the second the bubble lands; otherwise timing comes from text length and is squeezed to fit the Sequence.'},
    {name: 'contact', type: '{name, status?}', default: "{name: 'Jordan Reyes', status: 'Active now'}", description: 'Header of the window.'},
    {name: 'placeholder', type: 'string', default: "'Message...'", description: 'Composer placeholder.'},
    {name: 'align', type: "'center' | 'left'", default: "'center'", description: 'Window position. left leaves the right side of the frame for footage.'},
    {name: 'children', type: 'ReactNode | src', default: 'none', description: 'Optional footage behind the window (dimmed). Omit for the branded ground.'},
  ],
  sources: [
    {creator: 'Ali Abdaal', videoId: 'vghv2DLGvVg', t: '14:54', seconds: 894, note: 'Objection bubble with a small avatar, then a typing bubble, then reply bubbles stack about 0.8s apart; each scales from 0.8 with a fade and earlier ones shift up.'},
    {creator: 'Ali Abdaal', videoId: 'vghv2DLGvVg', t: '8:29', seconds: 509, note: 'Dark DM window mock; messages append with a short slide-up and the list scrolls so the newest sits above the input bar, one outgoing bubble on the right.'},
  ],
};

const initials = (name = '') => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase();

// Plan the conversation: when each typing/composing phase starts and when each bubble lands.
function plan(messages) {
  let cur = 0.55;
  return messages.map((m) => {
    const len = (m.text || '').length;
    const me = m.from === 'me';
    const lead = me ? Math.min(1.0, 0.3 + len * 0.018) : 0.8;
    const land = m.at != null ? m.at : cur + lead;
    const start = land - lead;
    cur = land + Math.min(1.0, 0.45 + len * 0.008);
    return {start, land, lead};
  });
}

function Dots({theme, t, size}) {
  const c = theme.colors;
  return (
    <div style={{display: 'flex', gap: size * 0.55, alignItems: 'center', height: size * 2}}>
      {[0, 1, 2].map((k) => {
        const ph = (t * 2.4 - k * 0.2) % 1;
        const up = Math.max(0, Math.sin(ph * Math.PI * 2));
        return <div key={k} style={{width: size, height: size, borderRadius: size, background: c.textMuted, opacity: 0.45 + 0.55 * up, transform: `translateY(${-up * size * 0.5}px)`}} />;
      })}
    </div>
  );
}

export default function ChatThread({
  theme: th = 'studio', messages = [], contact = {name: 'Jordan Reyes', status: 'Active now'}, placeholder = 'Message...',
  align = 'center', children,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t0 = useT();
  const dur = useDur();
  const fps = useFps();

  // Fit the whole exchange into the Sequence (squeeze, never stretch).
  const raw = plan(messages);
  const end = raw.length ? raw[raw.length - 1].land + 0.6 : 1;
  const k = Math.min(1, Math.max(0.2, (dur - 0.8) / end));
  const t = t0 / k;
  const steps = raw;

  const winIn = springAt(t0, 0.05, {damping: 16, stiffness: 150, fps});
  const exit = ramp(t0, dur - 0.45, 0.45, easeInOut);

  // Layout.
  const W = align === 'left' ? 1000 : 1280;
  const H = 930;
  const X = align === 'left' ? 110 : (1920 - W) / 2;
  const Y = (1080 - H) / 2 + 6;
  const headH = 116;
  const footH = 124;
  const fs = 42;
  const lineH = fs * 1.32;
  const padY = 20;
  const padX = 28;
  const maxText = W * 0.62;
  const charW = fs * 0.54;
  const estH = (text, extra = 0) => {
    const lines = Math.max(1, Math.ceil(((text || '').length * charW) / maxText));
    return lines * lineH + padY * 2 + extra;
  };
  const gap = 18;

  // Composer state: the latest 'me' message being typed.
  let composing = '';
  let sendPulse = 0;
  steps.forEach((s, i) => {
    const m = messages[i];
    if (m.from !== 'me') return;
    if (t >= s.start && t < s.land) {
      const n = Math.floor(((m.text || '').length * clamp01((t - s.start) / (s.lead * 0.78))));
      composing = (m.text || '').slice(0, n);
    }
    const d = t - (s.land - 0.12);
    if (d >= 0 && d < 0.45) sendPulse = Math.max(sendPulse, Math.sin(Math.PI * clamp01(d / 0.45)));
  });
  const typingThem = steps.findIndex((s, i) => messages[i].from !== 'me' && t >= s.start && t < s.land);
  const caretOn = Math.floor(t0 * 2.2) % 2 === 0;

  const avatarBg = c.tints[1 % c.tints.length];
  const meBg = c.tints[0];
  const radius = theme.radius.card;
  const tail = Math.min(radius, 6);

  return (
    <AbsoluteFill style={{opacity: 1 - exit}}>
      {children ? (
        <AbsoluteFill><Media src={children} /><AbsoluteFill style={{background: c.bg, opacity: 0.35}} /></AbsoluteFill>
      ) : <SceneBackground theme={theme} />}

      <div style={{
        position: 'absolute', left: X, top: Y, width: W, height: H, borderRadius: radius * 1.4, overflow: 'hidden',
        background: c.bg2, border: `${theme.hairline}px solid ${c.line}`, boxShadow: theme.shadow,
        opacity: clamp01(winIn * 1.6), transform: `scale(${0.94 + 0.06 * winIn - exit * 0.02})`,
      }}>
        {/* Header */}
        <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: headH, display: 'flex', alignItems: 'center', gap: 22, padding: '0 34px', borderBottom: `${theme.hairline}px solid ${c.line}`, background: c.surface}}>
          <svg width={22} height={36} viewBox="0 0 22 36"><path d="M18 4L5 18l13 14" fill="none" stroke={c.textMuted} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <div style={{width: 66, height: 66, borderRadius: theme.radius.pill > 10 ? '50%' : theme.radius.small, background: avatarBg, display: 'flex', alignItems: 'center', justifyContent: 'center', ...font(theme, 'display', {fontSize: 26, color: c.bg, fontStyle: 'normal'})}}>{initials(contact.name)}</div>
          <div style={{display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0, flex: 1}}>
            <div style={font(theme, 'body', {fontSize: 32, fontWeight: 700, color: c.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'})}>{contact.name}</div>
            {contact.status ? (
              <div style={{display: 'flex', alignItems: 'center', gap: 10}}>
                <div style={{width: 11, height: 11, borderRadius: 6, background: c.positive}} />
                <div style={font(theme, 'body', {fontSize: 21, color: c.textMuted, whiteSpace: 'nowrap'})}>{contact.status}</div>
              </div>
            ) : null}
          </div>
          {[0, 1].map((i) => (
            <svg key={i} width={40} height={40} viewBox="0 0 24 24" style={{opacity: 0.7}}>
              {i === 0
                ? <path d="M6.6 3.5l2.6 4-1.9 2.2a12 12 0 006.9 6.9l2.2-1.9 4 2.6-1.2 3.3c-.3.8-1.1 1.2-1.9 1.1C9.6 20.9 3.1 14.4 2.3 6.7c-.1-.8.3-1.6 1.1-1.9z" fill="none" stroke={c.textMuted} strokeWidth="1.8" strokeLinejoin="round" />
                : <g fill="none" stroke={c.textMuted} strokeWidth="1.8" strokeLinejoin="round"><rect x="2.5" y="6" width="13" height="12" rx="2.5" /><path d="M15.5 10.5l6-3.5v10l-6-3.5z" /></g>}
            </svg>
          ))}
        </div>

        {/* Thread: content + spacer, aligned to the end, so it sits at the top until it overflows, then scrolls. */}
        <div style={{
          position: 'absolute', left: 0, right: 0, top: headH, bottom: footH, overflow: 'hidden', padding: '0 40px',
          display: 'flex', flexDirection: 'column', justifyContent: 'flex-end',
          maskImage: 'linear-gradient(180deg, transparent 0, #000 70px)', WebkitMaskImage: 'linear-gradient(180deg, transparent 0, #000 70px)',
        }}>
          <div style={{display: 'flex', flexDirection: 'column', paddingTop: 40, flex: 'none'}}>
            {messages.map((m, i) => {
              const s = steps[i];
              if (t < s.land) return null;
              const me = m.from === 'me';
              const grow = easeOut(clamp01((t - s.land) / 0.28));
              const pop = springAt(t0, s.land * k, {damping: 13, stiffness: 240, fps});
              const tagH = m.tag ? 44 : 0;
              const h = estH(m.text, tagH);
              const firstOfRun = i === 0 || messages[i - 1].from !== m.from;
              const lastOfRun = i === messages.length - 1 || messages[i + 1].from !== m.from || t < steps[i + 1].land;
              return (
                <div key={i} style={{boxSizing: 'border-box', height: grow < 1 ? (h + gap) * grow : 'auto', flex: 'none', overflow: 'visible', paddingBottom: gap, marginTop: firstOfRun && i > 0 ? 10 : 0}}>
                  <div style={{
                    display: 'flex', flexDirection: 'column', alignItems: me ? 'flex-end' : 'flex-start',
                    opacity: clamp01(pop * 2.2), transform: `scale(${0.8 + 0.2 * pop})`, transformOrigin: me ? '100% 100%' : '0 100%',
                  }}>
                    {m.tag ? (
                      <div style={{
                        marginBottom: 10, marginLeft: me ? 0 : 62, padding: '6px 14px', borderRadius: theme.radius.pill,
                        border: `${theme.hairline}px solid ${me ? c.accent : c.line}`, background: me ? c.accent : c.surface2,
                        ...font(theme, 'label', {fontSize: 18, color: me ? c.onAccent : c.textMuted, whiteSpace: 'nowrap'}),
                      }}>{m.tag}</div>
                    ) : null}
                    <div style={{display: 'flex', alignItems: 'flex-end', gap: 14, flexDirection: me ? 'row-reverse' : 'row', maxWidth: '100%'}}>
                      {!me ? (
                        <div style={{width: 48, height: 48, flex: 'none', borderRadius: theme.radius.pill > 10 ? '50%' : theme.radius.small, background: avatarBg, opacity: lastOfRun ? 1 : 0, display: 'flex', alignItems: 'center', justifyContent: 'center', ...font(theme, 'display', {fontSize: 19, color: c.bg, fontStyle: 'normal'})}}>{initials(contact.name)}</div>
                      ) : null}
                      <div style={{
                        maxWidth: maxText + padX * 2, padding: `${padY}px ${padX}px`,
                        borderRadius: radius, [me ? 'borderBottomRightRadius' : 'borderBottomLeftRadius']: lastOfRun ? tail : radius,
                        background: me ? meBg : c.surface2, border: me ? 'none' : `${theme.hairline}px solid ${c.line}`,
                        ...font(theme, 'body', {fontSize: fs, lineHeight: 1.32, color: me ? c.bg : c.text, fontWeight: me ? 600 : 500,
                          display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical', overflow: 'hidden'}),
                      }}>{m.text}</div>
                    </div>
                  </div>
                </div>
              );
            })}
            {typingThem >= 0 ? (() => {
              const s = steps[typingThem];
              const a = ramp(t, s.start, 0.2) * (1 - ramp(t, s.land - 0.06, 0.06));
              return (
                <div style={{boxSizing: 'border-box', height: (lineH + padY * 2 + 8 + gap) * Math.min(1, ramp(t, s.start, 0.22)), flex: 'none', paddingBottom: gap}}>
                  <div style={{display: 'flex', alignItems: 'flex-end', gap: 14, opacity: a, transform: `scale(${0.85 + 0.15 * a})`, transformOrigin: '0 100%'}}>
                    <div style={{width: 48, height: 48, borderRadius: theme.radius.pill > 10 ? '50%' : theme.radius.small, background: avatarBg, display: 'flex', alignItems: 'center', justifyContent: 'center', ...font(theme, 'display', {fontSize: 19, color: c.bg, fontStyle: 'normal'})}}>{initials(contact.name)}</div>
                    <div style={{padding: `${padY + 4}px ${padX}px`, borderRadius: radius, borderBottomLeftRadius: tail, background: c.surface2, border: `${theme.hairline}px solid ${c.line}`}}>
                      <Dots theme={theme} t={t0} size={15} />
                    </div>
                  </div>
                </div>
              );
            })() : null}
          </div>
          <div style={{flex: '1 1 0'}} />
        </div>

        {/* Composer */}
        <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: footH, display: 'flex', alignItems: 'center', gap: 20, padding: '0 34px', borderTop: `${theme.hairline}px solid ${c.line}`, background: c.surface}}>
          <div style={{flex: 1, minWidth: 0, height: 70, borderRadius: theme.radius.pill, border: `${theme.hairline}px solid ${composing ? c.accent : c.line}`, background: c.bg2, padding: '0 28px', overflow: 'hidden', display: 'flex', alignItems: 'center'}}>
            {/* Text + spacer, end-aligned: short text sits left, long text keeps its tail (and caret) in view. */}
            <div style={{flex: 1, minWidth: 0, height: '100%', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'flex-end'}}>
              <div style={{flex: 'none', display: 'flex', alignItems: 'center'}}>
                <div style={font(theme, 'body', {fontSize: 28, color: composing ? c.text : c.textDim, whiteSpace: 'nowrap'})}>{composing || placeholder}</div>
                {composing && caretOn ? <div style={{width: 3, height: 34, marginLeft: 3, background: c.accent, flex: 'none'}} /> : null}
              </div>
              <div style={{flex: '1 1 0'}} />
            </div>
          </div>
          <div style={{
            width: 70, height: 70, flex: 'none', borderRadius: theme.radius.pill > 10 ? '50%' : theme.radius.pill, background: composing || sendPulse > 0 ? c.accent : c.surface2,
            display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${1 + sendPulse * 0.16})`,
            boxShadow: sendPulse > 0 && theme.glow(c.accent) !== 'none' ? `0 0 ${24 * sendPulse}px ${c.accent}` : 'none',
          }}>
            <svg width={34} height={34} viewBox="0 0 24 24"><path d="M12 19V5M5.5 11.5L12 5l6.5 6.5" fill="none" stroke={composing || sendPulse > 0 ? c.onAccent : c.textMuted} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <ChatThread
      theme={theme}
      contact={{name: 'Jordan Reyes', status: 'Active now'}}
      messages={[
        {from: 'them', text: 'Love the course, but $497 feels steep right now.', tag: 'Objection'},
        {from: 'me', text: 'Fair. How many sales did the old funnel lose last month?', tag: 'Reframe'},
        {from: 'them', text: 'Honestly? Probably 20 or so.'},
        {from: 'me', text: 'At $40 each, that pays for it in under a week.'},
        {from: 'them', text: 'Okay, fair. Send me the link.', tag: 'Close'},
      ]}
    />
  );
}
