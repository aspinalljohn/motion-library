import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOut, easeOutExpo, easeIn, lerp, clamp01, useTimeScale} from '../../core/motion.js';
import {resolveTheme, font} from '../../themes/index.jsx';
import {PlaceholderFace} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'subscribe-micro-nudge',
  name: 'Subscribe Micro Nudge',
  category: 'Logos & icons',
  kind: 'overlay',
  purpose: 'Minimal lower-left creator pill where a sleek cursor glides in, clicks Subscribe, flips it to Subscribed with a subtle bell shake, and slides away.',
  whenToUse: 'Once per video after delivering a strong early payoff or right before transitioning into the main walkthrough.',
  avoid: 'Opening seconds before any value is delivered, or over busy lower-left UI elements.',
  durationInFrames: 120,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'channel', type: 'string', default: "'Signal Lab'", description: 'Short channel name (1 to 3 words).'},
    {name: 'handle', type: 'string', default: "'@signallab'", description: 'Optional muted handle shown below the channel name.'},
    {name: 'ctaLabel', type: 'string', default: "'Subscribe'", description: 'Button label before the cursor click.'},
    {name: 'doneLabel', type: 'string', default: "'Subscribed'", description: 'Button label after the cursor click.'},
  ],
  sources: [
    {creator: 'Motion Library', videoId: 'round3-polish', t: '0:00', seconds: 0, note: 'Restrained lower-left subscribe pill: SVG cursor glides in, clicks Subscribe to flip into Subscribed with damped bell shake, then exits.'},
  ],
};

function BellIcon({size, color, shakeDeg = 0, ringBurst = 0}) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{display: 'block', flex: 'none', overflow: 'visible'}}>
      <g style={{transformOrigin: '12px 4px', transform: `rotate(${shakeDeg}deg)`}}>
        <path
          d="M18 8a6 6 0 1 0-12 0c0 6.2-2.6 8-2.6 8h17.2S18 14.2 18 8z"
          fill="none"
          stroke={color}
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M10.2 19.5a2 2 0 0 0 3.6 0"
          fill="none"
          stroke={color}
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      </g>
      {ringBurst > 0.02 && (
        <g opacity={ringBurst} stroke={color} strokeWidth="1.8" strokeLinecap="round" fill="none">
          <path d="M4.2 6.8a9 9 0 0 0-1.4 4.2" />
          <path d="M19.8 6.8a9 9 0 0 1 1.4 4.2" />
        </g>
      )}
    </svg>
  );
}

function CursorIcon({size, fill, stroke}) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" style={{display: 'block', filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.45))'}}>
      <path
        d="M5 3.5L22.5 14.2L14.4 16.1L10.6 23.8L5 3.5Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function SubscribeMicroNudge({
  theme: th = 'studio',
  channel = 'Signal Lab',
  handle = '@signallab',
  ctaLabel = 'Subscribe',
  doneLabel = 'Subscribed',
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const ts = useTimeScale(4);
  const {width: W, height: H} = useVideoConfig();
  const u = Math.min(W / 1920, H / 1080);

  // Timeline
  const pillIn = springAt(t, ts(0.08), {damping: 18, stiffness: 150, fps});
  const clickAt = ts(1.82);
  const cursorApproach = ramp(t, ts(0.75), ts(0.95), easeOutExpo);
  const cursorLeave = ramp(t, clickAt + ts(0.32), ts(0.55), easeIn);
  const exitStart = Math.max(clickAt + ts(1.0), dur - 0.62);
  const pillOut = ramp(t, exitStart, 0.52, easeIn);

  const press = t >= clickAt - 0.08 && t <= clickAt + 0.16
    ? Math.sin(clamp01((t - (clickAt - 0.08)) / 0.24) * Math.PI)
    : 0;
  const subscribed = t >= clickAt + 0.04;
  const dtAfterClick = Math.max(0, t - (clickAt + 0.04));

  const bellShake = subscribed ? Math.sin(dtAfterClick * 34) * Math.exp(-dtAfterClick * 4.8) * 20 : 0;
  const ringBurst = subscribed ? Math.sin(clamp01(dtAfterClick / 0.55) * Math.PI) * Math.exp(-dtAfterClick * 2.2) : 0;
  const ripple = subscribed ? ramp(t, clickAt + 0.04, 0.48, easeOut) : 0;

  // Cursor glides from lower-right to the center of the button, then drifts away.
  const cursorOp = clamp01(ramp(t, ts(0.75), ts(0.22), easeOut) * (1 - cursorLeave));
  const cursorX = lerp(115, 0, cursorApproach) + lerp(0, 36, cursorLeave);
  const cursorY = lerp(88, 0, cursorApproach) + lerp(0, 34, cursorLeave);
  const cursorScale = 1 - press * 0.14;

  const pillOp = clamp01(pillIn * 1.6) * (1 - pillOut);
  const pillX = (1 - pillIn) * -44 - pillOut * 56;
  const pillR = theme.radius.pill;
  const avatarR = theme.radius.pill;
  const initial = (channel || 'S').trim().charAt(0).toUpperCase();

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
          alignItems: 'center',
          gap: 20,
          padding: '13px 16px 13px 15px',
          borderRadius: pillR,
          background: c.surface,
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
          border: `${theme.hairline}px solid ${c.line}`,
          boxShadow: theme.shadow,
          opacity: pillOp,
          transform: `translateX(${pillX}px)`,
        }}>
          {/* Avatar badge */}
          <div style={{
            width: 56,
            height: 56,
            borderRadius: avatarR,
            background: c.accent,
            color: c.onAccent,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flex: 'none',
            ...font(theme, 'display', {fontSize: 27, lineHeight: 1}),
          }}>
            {initial}
          </div>

          {/* Channel label */}
          <div style={{display: 'flex', flexDirection: 'column', minWidth: 0, maxWidth: 260, paddingRight: 10}}>
            <div style={font(theme, 'display', {
              fontSize: 25,
              lineHeight: 1.15,
              color: c.text,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            })}>
              {channel}
            </div>
            {handle && (
              <div style={font(theme, 'body', {
                fontSize: 16,
                lineHeight: 1.2,
                color: c.textMuted,
                marginTop: 2,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              })}>
                {handle}
              </div>
            )}
          </div>

          {/* Subscribe / Subscribed button */}
          <div style={{position: 'relative', flex: 'none'}}>
            {ripple > 0 && ripple < 1 && (
              <div style={{
                position: 'absolute',
                inset: -3,
                borderRadius: pillR,
                border: `2px solid ${c.accent}`,
                transform: `scale(${1 + ripple * 0.22}, ${1 + ripple * 0.45})`,
                opacity: (1 - ripple) * 0.85,
              }} />
            )}
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 9,
              minWidth: 180,
              padding: '14px 24px',
              borderRadius: pillR,
              background: subscribed ? c.surface2 : c.accent,
              color: subscribed ? c.text : c.onAccent,
              border: `${theme.hairline}px solid ${subscribed ? c.line : 'transparent'}`,
              transform: `scale(${1 - press * 0.08})`,
              ...font(theme, 'body', {fontSize: 20, fontWeight: 700, lineHeight: 1, whiteSpace: 'nowrap'}),
            }}>
              {subscribed && <BellIcon size={21} color={c.accent} shakeDeg={bellShake} ringBurst={ringBurst} />}
              {subscribed ? doneLabel : ctaLabel}
            </div>

            {/* Gliding SVG cursor anchored to the button center */}
            {cursorOp > 0.01 && (
              <div style={{
                position: 'absolute',
                left: '58%',
                top: '56%',
                opacity: cursorOp,
                transform: `translate(${cursorX}px, ${cursorY}px) scale(${cursorScale})`,
                transformOrigin: '4px 3px',
                zIndex: 5,
              }}>
                <CursorIcon size={34} fill="#ffffff" stroke="#101113" />
              </div>
            )}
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
      <SubscribeMicroNudge theme={theme} channel="Signal Lab" handle="@signallab" />
    </AbsoluteFill>
  );
}
