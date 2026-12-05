import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, ramp, easeOutExpo, easeIn, clamp01, useTimeScale} from '../../core/motion.js';
import {resolveTheme, font} from '../../themes/index.jsx';
import {PlaceholderFace} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'speaker-lower-third',
  name: 'Speaker Lower Third',
  category: 'Annotations',
  kind: 'overlay',
  purpose: 'Introduces a speaker with a restrained lower-left name and role plate: an accent bar draws in, the card masks open from the left, holds cleanly, and retracts.',
  whenToUse: 'The first time a presenter, guest, or interviewee appears on camera, or when cutting back to a second speaker after a long screen section.',
  avoid: 'Repeating on every cut to the same speaker, or stacking over bottom-left captions or screen UI that needs to be read.',
  durationInFrames: 120,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'name', type: 'string', default: "'Jordan Ellis'", description: 'Speaker display name (1 to 3 words).'},
    {name: 'role', type: 'string', default: "'Automation Lead · Northwind Ops'", description: 'Muted role and company line below the name.'},
    {name: 'eyebrow', type: 'string', default: "''", description: 'Optional short uppercase label above the name (e.g. "HOST" or "GUEST").'},
  ],
  sources: [
    {creator: 'Motion Library', videoId: 'round3-polish', t: '0:00', seconds: 0, note: 'Restrained editorial lower-third: vertical accent rule draws in, surface card wipes open from left, holds, and retracts cleanly in lower-left safe zone.'},
  ],
};

export default function SpeakerLowerThird({
  theme: th = 'studio',
  name = 'Jordan Ellis',
  role = 'Automation Lead · Northwind Ops',
  eyebrow = '',
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const ts = useTimeScale(4);
  const {width: W, height: H} = useVideoConfig();
  const u = Math.min(W / 1920, H / 1080);

  // Timeline: bar draws in -> card masks open -> text settles -> clean hold -> retract.
  const exitStart = Math.max(ts(1.2), dur - 0.68);
  const barIn = ramp(t, ts(0.05), ts(0.3), easeOutExpo);
  const cardIn = ramp(t, ts(0.24), ts(0.68), easeOutExpo);
  const nameIn = ramp(t, ts(0.38), ts(0.45), easeOutExpo);
  const roleIn = ramp(t, ts(0.5), ts(0.45), easeOutExpo);

  const cardOut = ramp(t, exitStart, 0.4, easeIn);
  const barOut = ramp(t, exitStart + 0.26, 0.28, easeIn);

  const barScale = clamp01(barIn * (1 - barOut));
  const reveal = clamp01(cardIn * (1 - cardOut));
  const textFade = 1 - ramp(t, exitStart, 0.22, easeIn);
  const nameOp = clamp01(nameIn * textFade);
  const roleOp = clamp01(roleIn * textFade);
  const R = theme.radius.small;

  return (
    <AbsoluteFill style={{pointerEvents: 'none', overflow: 'hidden'}}>
      <div style={{
        position: 'absolute',
        left: (W - 1920 * u) / 2,
        top: (H - 1080 * u) / 2,
        width: 1920,
        height: 1080,
        transform: `scale(${u})`,
        transformOrigin: '0 0',
      }}>
        <div style={{
          position: 'absolute',
          left: 96,
          bottom: 96,
          display: 'inline-flex',
          alignItems: 'stretch',
          maxWidth: 820,
        }}>
          {/* Vertical accent rule */}
          <div style={{
            width: 6,
            flex: 'none',
            background: c.accent,
            borderRadius: R > 0 ? `${Math.min(R, 4)}px 0 0 ${Math.min(R, 4)}px` : 0,
            transform: `scaleY(${barScale})`,
            transformOrigin: 'center bottom',
            boxShadow: theme.glow(c.accent),
            position: 'relative',
            zIndex: 2,
          }} />

          {/* Masked surface plate */}
          <div style={{
            clipPath: `inset(-64px ${(1 - reveal) * 100}% -64px 0px)`,
            WebkitClipPath: `inset(-64px ${(1 - reveal) * 100}% -64px 0px)`,
          }}>
            <div style={{
              background: c.surface,
              backdropFilter: 'blur(14px)',
              WebkitBackdropFilter: 'blur(14px)',
              borderTop: `${theme.hairline}px solid ${c.line}`,
              borderRight: `${theme.hairline}px solid ${c.line}`,
              borderBottom: `${theme.hairline}px solid ${c.line}`,
              borderRadius: `0 ${R}px ${R}px 0`,
              boxShadow: theme.shadow,
              padding: eyebrow ? '20px 44px 24px 32px' : '24px 44px 26px 32px',
              minWidth: 380,
              maxWidth: 800,
              transform: `translateX(${(1 - reveal) * -28}px)`,
            }}>
              {eyebrow && (
                <div style={font(theme, 'label', {
                  fontSize: 15,
                  lineHeight: 1.2,
                  color: c.accent,
                  marginBottom: 6,
                  opacity: nameOp,
                  transform: `translateX(${(1 - nameIn) * -14}px)`,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                })}>
                  {eyebrow}
                </div>
              )}
              <div style={font(theme, 'display', {
                fontSize: 46,
                lineHeight: 1.08,
                color: c.text,
                opacity: nameOp,
                transform: `translateX(${(1 - nameIn) * -18}px)`,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              })}>
                {name}
              </div>
              {role && (
                <div style={font(theme, 'body', {
                  fontSize: 24,
                  lineHeight: 1.3,
                  color: c.textMuted,
                  marginTop: 6,
                  opacity: roleOp,
                  transform: `translateX(${(1 - roleIn) * -14}px)`,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                })}>
                  {role}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <AbsoluteFill>
      <PlaceholderFace />
      <SpeakerLowerThird
        theme={theme}
        eyebrow="HOST"
        name="Jordan Ellis"
        role="Workflow Architect · Signal Labs"
      />
    </AbsoluteFill>
  );
}
