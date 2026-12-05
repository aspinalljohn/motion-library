import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOut, easeIn, clamp01, lerp, useTimeScale} from '../../core/motion.js';
import {resolveTheme, font} from '../../themes/index.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'timer-countdown-bar',
  name: 'Timer Countdown Bar',
  category: 'Annotations',
  kind: 'overlay',
  purpose: 'Clean corner stopwatch and countdown pill positioned in the top-right or top-left with live tabular-nums time, a smooth SVG progress ring and drain bar, optional label, and a subtle warning pulse in the final beat.',
  whenToUse: 'During live demos, speed-runs, or timed builds over screen footage ("watch how long this actually takes", "we have thirty seconds on the clock").',
  avoid: 'Placing in the lower-right 25% of the frame or pairing with long multi-word labels.',
  durationInFrames: 150,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'startSeconds', type: 'number', default: '30', description: 'Starting clock value in seconds.'},
    {name: 'endSeconds', type: 'number', default: '25', description: 'Ending clock value in seconds reached near the end of the clip.'},
    {name: 'label', type: 'string', default: "'Live build'", description: 'Short uppercase label above the clock (1 to 3 words).'},
    {name: 'position', type: "'top-right' | 'top-left'", default: "'top-right'", description: 'Corner anchor in the upper frame.'},
    {name: 'warningFraction', type: 'number', default: '0.28', description: 'Final fraction of the clip where the warning pulse activates.'},
  ],
  sources: [
    {creator: 'Documentary reference', videoId: 'round3-documentary', t: '0:00', seconds: 0, note: 'Corner countdown pill in top-right/top-left with tabular-nums clock, SVG progress ring and bar, short label, and final-beat warning pulse.'},
  ],
};

function formatClock(totalSeconds) {
  const s = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function TimerCountdownBar({
  theme: th = 'studio',
  startSeconds = 30,
  endSeconds = 25,
  label = 'Live build',
  position = 'top-right',
  warningFraction = 0.28,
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

  const enter = springAt(t, ts(0.08), {damping: 19, stiffness: 160, fps});
  const out = ramp(t, dur - 0.34, 0.34, easeIn);

  // Run countdown smoothly across the active hold window.
  const activeStart = ts(0.15);
  const activeEnd = Math.max(activeStart + 0.5, dur - 0.36);
  const prog = clamp01((t - activeStart) / (activeEnd - activeStart));
  const currentSec = lerp(startSeconds, endSeconds, prog);
  const remainingFrac = 1 - prog;

  // Warning state during the final beat.
  const warnStart = 1 - clamp01(warningFraction);
  const inWarn = prog >= warnStart;
  const warnLocal = inWarn ? (prog - warnStart) / Math.max(0.01, warningFraction) : 0;
  const pulseWave = inWarn ? Math.pow(Math.max(0, Math.sin(warnLocal * Math.PI * 3)), 2) : 0;
  const activeColor = inWarn ? c.warning : c.accent;

  // SVG ring geometry.
  const ringSize = 56;
  const strokeW = 5;
  const radius = (ringSize - strokeW) / 2;
  const circ = 2 * Math.PI * radius;
  const dashOffset = circ * (1 - remainingFrac);

  const slideX = (1 - enter) * (position === 'top-right' ? 32 : -32);
  const cardScale = lerp(0.92, 1, clamp01(enter)) * (1 + pulseWave * 0.025);

  return (
    <AbsoluteFill style={{pointerEvents: 'none', overflow: 'hidden'}}>
      <div style={{
        position: 'absolute', left: (W - 1920 * u) / 2, top: (H - 1080 * u) / 2,
        width: 1920, height: 1080, transform: `scale(${u})`, transformOrigin: '0 0',
        opacity: 1 - out,
      }}>
        <div style={{
          position: 'absolute',
          top: 58,
          ...(position === 'top-left' ? {left: 64} : {right: 64}),
          transform: `translate3d(${slideX}px, 0, 0) scale(${cardScale})`,
          transformOrigin: position === 'top-left' ? 'left top' : 'right top',
          opacity: clamp01(enter * 2),
        }}>
          {/* Outer warning ripple in final beat (non-flat skins) */}
          {!flat && inWarn && pulseWave > 0.05 && (
            <div style={{
              position: 'absolute', inset: -4, borderRadius: theme.radius.card + 4,
              border: `2px solid ${c.warning}`,
              opacity: pulseWave * 0.55,
              transform: `scale(${1 + (1 - pulseWave) * 0.05})`,
              pointerEvents: 'none',
            }} />
          )}

          <div style={{
            position: 'relative',
            minWidth: 276,
            borderRadius: theme.radius.card,
            background: `linear-gradient(${c.surface}, ${c.surface}), ${c.bg}`,
            border: `${theme.hairline * (inWarn ? 1.5 : 1)}px solid ${inWarn ? c.warning : c.line}`,
            boxShadow: theme.shadow,
            overflow: 'hidden',
          }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 18,
              padding: '18px 26px 20px 20px',
            }}>
              {/* SVG progress ring */}
              <div style={{position: 'relative', width: ringSize, height: ringSize, flex: 'none'}}>
                <svg width={ringSize} height={ringSize} viewBox={`0 0 ${ringSize} ${ringSize}`} style={{display: 'block', transform: 'rotate(-90deg)'}}>
                  <circle cx={ringSize / 2} cy={ringSize / 2} r={radius} fill="none" stroke={c.line} strokeWidth={strokeW} />
                  <circle
                    cx={ringSize / 2} cy={ringSize / 2} r={radius} fill="none"
                    stroke={activeColor} strokeWidth={strokeW}
                    strokeLinecap={flat ? 'butt' : 'round'}
                    strokeDasharray={circ}
                    strokeDashoffset={dashOffset}
                  />
                </svg>
                {/* Live center dot */}
                <div style={{
                  position: 'absolute', left: '50%', top: '50%',
                  width: 10, height: 10, borderRadius: theme.radius.pill,
                  background: activeColor,
                  transform: `translate(-50%, -50%) scale(${1 + (inWarn ? pulseWave * 0.35 : Math.sin(t * 4) * 0.12)})`,
                  boxShadow: theme.glow(activeColor),
                }} />
              </div>

              {/* Label + live tabular-nums readout */}
              <div style={{display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0}}>
                {label && (
                  <div style={font(theme, 'label', {
                    fontSize: 15, color: inWarn ? c.warning : c.textMuted,
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 220,
                  })}>
                    {label}
                  </div>
                )}
                <div style={font(theme, 'display', {
                  fontSize: 44, lineHeight: 1, color: inWarn ? c.warning : c.text,
                  fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap',
                })}>
                  {formatClock(currentSec)}
                </div>
              </div>
            </div>

            {/* Bottom smooth progress bar */}
            <div style={{height: 5, width: '100%', background: c.surface2}}>
              <div style={{
                height: '100%',
                width: `${remainingFrac * 100}%`,
                background: activeColor,
              }} />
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
      <PlaceholderScreen variant="app" />
      <TimerCountdownBar
        theme={theme}
        startSeconds={30}
        endSeconds={25}
        label="Live build"
        position="top-right"
      />
    </AbsoluteFill>
  );
}
