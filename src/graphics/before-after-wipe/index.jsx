import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOut, easeInOut, easeOutExpo, easeIn, lerp, clamp01, useTimeScale} from '../../core/motion.js';
import {resolveTheme, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'before-after-wipe',
  name: 'Before / After Wipe',
  category: 'Layouts',
  kind: 'wrapper',
  purpose: 'Compares two versions of a screen or visual with an animated vertical split-screen wipe, crisp corner pills, and a sliding divider handle.',
  whenToUse: 'When showing a transformation: a raw draft vs finished output, a slow manual sheet vs an automated dashboard, or an unedited vs polished frame.',
  avoid: 'Two unrelated shots that do not share framing or subject. Keep labels to 1–2 words.',
  durationInFrames: 150,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'before', type: 'ReactNode | src', default: 'none', description: 'Left-side footage or image (the "before" state).'},
    {name: 'after', type: 'ReactNode | src', default: 'none', description: 'Right-side footage or image (the "after" state).'},
    {name: 'beforeLabel', type: 'string', default: "'Before'", description: 'Top-left corner pill text (empty string hides it).'},
    {name: 'afterLabel', type: 'string', default: "'After'", description: 'Top-right corner pill text (empty string hides it).'},
    {name: 'startPos', type: 'number', default: '0.82', description: 'Initial divider X fraction (0..1) before the wipe begins.'},
    {name: 'revealPos', type: 'number', default: '0.18', description: 'Divider X fraction at peak reveal of the "after" side.'},
    {name: 'settlePos', type: 'number', default: '0.5', description: 'Final resting divider X fraction for side-by-side comparison.'},
  ],
  sources: [
    {creator: 'Motion Library', videoId: 'round3-screen-demo', t: '0:00', seconds: 0, note: 'Vertical split-screen wipe slider comparing before and after states with corner label pills and a centered sliding handle.'},
  ],
};

function Chevron({dir = 'left', size = 18, color}) {
  const d = dir === 'left' ? 'M14 5l-7 7 7 7' : 'M10 5l7 7-7 7';
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{display: 'block', flex: 'none'}}>
      <path d={d} fill="none" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function BeforeAfterWipe({
  theme: th = 'studio',
  before = null,
  after = null,
  beforeLabel = 'Before',
  afterLabel = 'After',
  startPos = 0.82,
  revealPos = 0.18,
  settlePos = 0.5,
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

  // Divider position: start at startPos -> sweep left to revealPos -> ease back to settlePos.
  const sweep1 = ramp(t, ts(0.35), ts(1.85), easeInOut);
  const sweep2 = ramp(t, ts(2.65), ts(1.25), easeInOut);
  const pos = clamp01(lerp(lerp(startPos, revealPos, sweep1), settlePos, sweep2));
  const pct = pos * 100;

  // Entrances / exits.
  const uiIn = springAt(t, ts(0.08), {damping: 18, stiffness: 150, fps});
  const pillIn = ramp(t, ts(0.12), ts(0.4), easeOutExpo);
  const out = ramp(t, dur - 0.4, 0.4, easeIn);
  const vis = clamp01(uiIn) * (1 - out);

  // Fade a label gently if its side is compressed very thin.
  const beforeFade = clamp01((pos - 0.06) / 0.1);
  const afterFade = clamp01((1 - pos - 0.06) / 0.1);

  const handleSize = 74;
  const handleRadius = flat ? theme.radius.pill : 999;
  const lineW = flat ? 3 : 4;
  const dividerX = pos * 1920;

  return (
    <AbsoluteFill style={{backgroundColor: c.bg, overflow: 'hidden'}}>
      {/* After layer (full frame behind) */}
      <AbsoluteFill>
        {after ? <Media src={after} /> : <AbsoluteFill style={{background: c.bg2}} />}
      </AbsoluteFill>

      {/* Before layer (clipped to left of divider) */}
      <AbsoluteFill style={{clipPath: `inset(0 ${(100 - pct).toFixed(3)}% 0 0)`}}>
        {before ? <Media src={before} /> : <AbsoluteFill style={{background: c.surface}} />}
      </AbsoluteFill>

      {/* 1920x1080 scaled UI chrome */}
      <div style={{
        position: 'absolute',
        left: (W - 1920 * u) / 2,
        top: (H - 1080 * u) / 2,
        width: 1920,
        height: 1080,
        transform: `scale(${u})`,
        transformOrigin: '0 0',
        pointerEvents: 'none',
      }}>
        {/* Vertical divider line */}
        <div style={{
          position: 'absolute',
          left: dividerX - lineW / 2,
          top: 0,
          bottom: 0,
          width: lineW,
          backgroundColor: c.accent,
          boxShadow: flat ? 'none' : `0 0 18px rgba(0,0,0,.55), ${theme.glow(c.accent) === 'none' ? '0 0 0 transparent' : theme.glow(c.accent)}`,
          opacity: vis,
        }} />

        {/* Centered handle */}
        <div style={{
          position: 'absolute',
          left: dividerX - handleSize / 2,
          top: 540 - handleSize / 2,
          width: handleSize,
          height: handleSize,
          borderRadius: handleRadius,
          backgroundColor: c.surface,
          border: `${flat ? 2 : 3}px solid ${c.accent}`,
          boxShadow: theme.shadow,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 4,
          opacity: vis,
          transform: `scale(${lerp(0.75, 1, clamp01(uiIn)) * (1 - out * 0.1)})`,
        }}>
          <Chevron dir="left" size={22} color={c.text} />
          <Chevron dir="right" size={22} color={c.text} />
        </div>

        {/* Before pill (top-left) */}
        {beforeLabel && (
          <div style={{
            position: 'absolute',
            left: 44,
            top: 40,
            padding: '12px 24px',
            borderRadius: theme.radius.pill,
            backgroundColor: c.surface,
            border: `${theme.hairline * 1.5}px solid ${c.line}`,
            boxShadow: theme.shadow,
            opacity: pillIn * beforeFade * (1 - out),
            transform: `translateY(${(1 - pillIn) * -14}px)`,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}>
            <div style={{width: 10, height: 10, borderRadius: flat ? 0 : 999, backgroundColor: c.textMuted}} />
            <span style={font(theme, 'label', {fontSize: 24, color: c.text, whiteSpace: 'nowrap'})}>{beforeLabel}</span>
          </div>
        )}

        {/* After pill (top-right) */}
        {afterLabel && (
          <div style={{
            position: 'absolute',
            right: 44,
            top: 40,
            padding: '12px 24px',
            borderRadius: theme.radius.pill,
            backgroundColor: c.accent,
            border: `${theme.hairline * 1.5}px solid ${c.accent}`,
            boxShadow: theme.shadow,
            opacity: pillIn * afterFade * (1 - out),
            transform: `translateY(${(1 - pillIn) * -14}px)`,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}>
            <div style={{width: 10, height: 10, borderRadius: flat ? 0 : 999, backgroundColor: c.onAccent}} />
            <span style={font(theme, 'label', {fontSize: 24, color: c.onAccent, whiteSpace: 'nowrap'})}>{afterLabel}</span>
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <BeforeAfterWipe
      theme={theme}
      before={<PlaceholderScreen variant="doc" mode="light" />}
      after={<PlaceholderScreen variant="dashboard" mode="dark" />}
      beforeLabel="Before"
      afterLabel="After"
    />
  );
}
