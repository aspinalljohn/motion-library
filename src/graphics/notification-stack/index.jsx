import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOut, easeOutExpo, easeIn, clamp01, lerp, useTimeScale} from '../../core/motion.js';
import {resolveTheme, font} from '../../themes/index.jsx';
import {PlaceholderFace} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'notification-stack',
  name: 'Notification Stack',
  category: 'Cards & proof',
  kind: 'overlay',
  purpose: 'Cascading notification toasts that slide into the top-left or top-center with crisp spring entrances, gently pushing earlier alerts down the stack to show live momentum or automated results.',
  whenToUse: 'When illustrating real-time outputs, incoming orders, completed automations, or compounding proof while the presenter talks ("and then the pings start rolling in", "every time a run finishes").',
  avoid: 'More than 4 simultaneous visible items or long multi-sentence descriptions; never place in the lower-right 25% of the frame.',
  durationInFrames: 150,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'items', type: 'Array<{title, subtitle?, value?, time?, icon?, tone?}>', default: '[]', description: 'Notifications in arrival order (newest slides in at the top and pushes earlier items down).'},
    {name: 'position', type: "'top-left' | 'top-center'", default: "'top-left'", description: 'Anchor region in the upper frame.'},
    {name: 'staggerSec', type: 'number', default: '0.82', description: 'Seconds between successive toast arrivals.'},
    {name: 'maxVisible', type: 'number', default: '4', description: 'Maximum stacked toasts kept visible at once.'},
  ],
  sources: [
    {creator: 'Documentary reference', videoId: 'round3-documentary', t: '0:00', seconds: 0, note: 'Cascading notification toasts sliding into top-left/top-center with spring entrances, icon badge, value, timestamp, and smooth downward stack push.'},
  ],
};

function ToastIcon({name = 'check', size = 26, color}) {
  const p = {fill: 'none', stroke: color, strokeWidth: 2.3, strokeLinecap: 'round', strokeLinejoin: 'round'};
  const g = {
    check: <path d="M5 12.5l4.5 4.5L19 7" {...p} />,
    dollar: <><path d="M12 3v18" {...p} /><path d="M16.5 7.5c0-1.9-2-3.2-4.5-3.2S7.5 5.6 7.5 7.5c0 2 1.8 2.9 4.5 3.5s4.5 1.5 4.5 3.6c0 2-2 3.4-4.5 3.4s-4.5-1.3-4.5-3.3" {...p} /></>,
    bolt: <path d="M13 3L4.5 14H12l-1 7 8.5-11H12l1-7z" {...p} />,
    bell: <><path d="M18 16H6l1.5-2V10a4.5 4.5 0 0 1 9 0v4L18 16z" {...p} /><path d="M10 19a2 2 0 0 0 4 0" {...p} /></>,
    mail: <><rect x="3.5" y="5.5" width="17" height="13" rx="2" {...p} /><path d="M4.5 7l7.5 5.5L19.5 7" {...p} /></>,
  }[name] || <path d="M5 12.5l4.5 4.5L19 7" {...p} />;
  return <svg width={size} height={size} viewBox="0 0 24 24" style={{display: 'block', flex: 'none'}}>{g}</svg>;
}

export default function NotificationStack({
  theme: th = 'studio',
  items = [],
  position = 'top-left',
  staggerSec = 0.82,
  maxVisible = 4,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const ts = useTimeScale(5);
  const {width: W, height: H} = useVideoConfig();
  const u = Math.min(W / 1920, H / 1080);
  const flat = theme.shadow === 'none';

  const list = Array.isArray(items) ? items : [];
  const cardW = 580;
  const cardH = 104;
  const gap = 14;
  const step = cardH + gap;
  const anchorX = position === 'top-center' ? (1920 - cardW) / 2 : 72;
  const anchorY = 64;

  const out = ramp(t, dur - 0.36, 0.36, easeIn);
  const startTimes = list.map((_, i) => ts(0.18 + i * staggerSec));

  const toneColor = (tone) => {
    if (tone === 'positive') return c.positive;
    if (tone === 'warning') return c.warning;
    if (tone === 'neutral') return c.surface2;
    return c.accent;
  };

  return (
    <AbsoluteFill style={{pointerEvents: 'none', overflow: 'hidden'}}>
      <div style={{
        position: 'absolute', left: (W - 1920 * u) / 2, top: (H - 1080 * u) / 2,
        width: 1920, height: 1080, transform: `scale(${u})`, transformOrigin: '0 0',
        opacity: 1 - out,
      }}>
        <div style={{position: 'absolute', left: anchorX, top: anchorY, width: cardW}}>
          {list.map((item, i) => {
            const enterAt = startTimes[i];
            if (t < enterAt - 0.02) return null;

            const enter = springAt(t, enterAt, {damping: 18, stiffness: 170, fps});
            const enterFade = ramp(t, enterAt, ts(0.22), easeOutExpo);

            // Smoothly push this card down each time a newer item arrives after it.
            let slot = 0;
            for (let j = i + 1; j < list.length; j++) {
              if (t >= startTimes[j]) {
                slot += springAt(t, startTimes[j], {damping: 22, stiffness: 150, fps});
              }
            }

            if (slot > maxVisible + 0.1) return null;
            const overflowFade = slot > maxVisible - 1 ? 1 - clamp01(slot - (maxVisible - 1)) : 1;

            const y = slot * step - (1 - enter) * 30;
            const xSlide = position === 'top-left' ? (1 - enter) * -28 : 0;
            const depthScale = 1 - Math.min(slot, 3) * 0.018;
            const scale = lerp(0.94, 1, clamp01(enter)) * depthScale;
            const depthOpacity = 1 - Math.min(slot, 3) * 0.08;
            const isNewest = slot < 0.35;

            const isNeutral = item.tone === 'neutral';
            const badgeBg = toneColor(item.tone);
            const accentStroke = isNeutral ? c.textMuted : badgeBg;
            const badgeFg = isNeutral ? c.text : (item.tone === 'positive' || item.tone === 'warning' ? c.bg : c.onAccent);
            const pingPulse = ramp(t, enterAt + 0.04, ts(0.55), easeOut);

            return (
              <div
                key={i}
                style={{
                  position: 'absolute', left: 0, top: 0, width: cardW, height: cardH,
                  transform: `translate3d(${xSlide}px, ${y}px, 0) scale(${scale})`,
                  transformOrigin: position === 'top-left' ? 'left top' : 'center top',
                  opacity: enterFade * depthOpacity * overflowFade,
                  zIndex: 10 + i,
                }}
              >
                <div style={{
                  position: 'relative', width: '100%', height: '100%',
                  borderRadius: theme.radius.card,
                  background: `linear-gradient(${c.surface}, ${c.surface}), ${c.bg}`,
                  border: `${theme.hairline}px solid ${isNewest ? accentStroke : c.line}`,
                  boxShadow: theme.shadow,
                  padding: '0 22px',
                  display: 'flex', alignItems: 'center', gap: 18,
                  overflow: 'hidden',
                }}>
                  {/* Crisp left accent strip on arrival */}
                  <div style={{
                    position: 'absolute', left: 0, top: 0, bottom: 0, width: flat ? 4 : 5,
                    background: accentStroke, opacity: isNewest ? 1 : 0.45,
                  }} />

                  {/* Icon badge */}
                  <div style={{position: 'relative', width: 54, height: 54, flex: 'none'}}>
                    {!flat && pingPulse > 0 && pingPulse < 1 && (
                      <div style={{
                        position: 'absolute', inset: -3, borderRadius: theme.radius.small + 3,
                        border: `2px solid ${badgeBg}`,
                        transform: `scale(${1 + pingPulse * 0.45})`,
                        opacity: (1 - pingPulse) * 0.65,
                      }} />
                    )}
                    <div style={{
                      width: 54, height: 54, borderRadius: theme.radius.small,
                      background: badgeBg, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <ToastIcon name={item.icon} size={27} color={badgeFg} />
                    </div>
                  </div>

                  {/* Copy */}
                  <div style={{flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4}}>
                    <div style={font(theme, 'body', {
                      fontSize: 24, fontWeight: 700, lineHeight: 1.15, color: c.text,
                      whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                    })}>
                      {item.title}
                    </div>
                    {item.subtitle && (
                      <div style={font(theme, 'body', {
                        fontSize: 19, lineHeight: 1.2, color: c.textMuted,
                        whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                      })}>
                        {item.subtitle}
                      </div>
                    )}
                  </div>

                  {/* Right value + timestamp */}
                  <div style={{
                    flex: 'none', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 5,
                  }}>
                    {item.value && (
                      <div style={{
                        padding: '4px 11px', borderRadius: theme.radius.pill,
                        background: c.surface2, border: `${theme.hairline}px solid ${c.line}`,
                        ...font(theme, 'body', {
                          fontSize: 19, fontWeight: 700, color: isNewest && !isNeutral ? badgeBg : c.text,
                          fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap',
                        }),
                      }}>
                        {item.value}
                      </div>
                    )}
                    {item.time && (
                      <div style={font(theme, 'label', {
                        fontSize: 13, color: c.textDim, whiteSpace: 'nowrap',
                      })}>
                        {item.time}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <AbsoluteFill>
      <PlaceholderFace />
      <NotificationStack
        theme={theme}
        position="top-left"
        items={[
          {title: 'Daily digest synced', subtitle: '42 support tickets clustered', value: '0.9s', time: '4m ago', icon: 'bolt', tone: 'neutral'},
          {title: 'PR auto-merged', subtitle: 'Nightly agent passed all checks', value: '14 files', time: '2m ago', icon: 'check', tone: 'positive'},
          {title: 'Lead brief scored', subtitle: 'Inbound form routed to queue', value: '94% fit', time: '1m ago', icon: 'bell', tone: 'warning'},
          {title: 'Invoice settled', subtitle: 'Monthly retainer #1042 paid', value: '+$2,400', time: 'now', icon: 'dollar', tone: 'accent'},
        ]}
      />
    </AbsoluteFill>
  );
}
