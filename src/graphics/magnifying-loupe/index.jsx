import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOutExpo, easeInOut, easeIn, lerp, clamp01, useTimeScale} from '../../core/motion.js';
import {resolveTheme, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'magnifying-loupe',
  name: 'Magnifying Loupe',
  category: 'Annotations',
  kind: 'wrapper',
  purpose: 'Glides a magnifying lens across screen footage, zooming the detail inside the clipped rim while subtly dimming the surrounding frame.',
  whenToUse: 'When pointing out a small number, chart spike, or UI setting in a dense screen recording without cutting away to a full-frame crop.',
  avoid: 'Moving the loupe too fast to read, or parking it in the lower-right 25% of the frame.',
  durationInFrames: 150,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'src', type: 'ReactNode | src', default: 'none', description: 'Footage or image to magnify (falls back to children).'},
    {name: 'children', type: 'ReactNode | src', default: 'none', description: 'Alternative way to pass footage as children.'},
    {name: 'zoom', type: 'number', default: '1.7', description: 'Magnification factor inside the lens.'},
    {name: 'radius', type: 'number', default: '175', description: 'Lens half-size in 1920x1080 design pixels.'},
    {name: 'startX', type: 'number', default: '0.36', description: 'Start X fraction (0..1) of the lens center.'},
    {name: 'startY', type: 'number', default: '0.26', description: 'Start Y fraction (0..1) of the lens center.'},
    {name: 'endX', type: 'number', default: '0.65', description: 'Target X fraction (0..1) where the lens settles.'},
    {name: 'endY', type: 'number', default: '0.5', description: 'Target Y fraction (0..1) where the lens settles.'},
    {name: 'caption', type: 'string', default: "''", description: 'Optional short caption tag anchored above the lens (1–3 words).'},
  ],
  sources: [
    {creator: 'Motion Library', videoId: 'round3-screen-demo', t: '0:00', seconds: 0, note: 'Circular/rounded magnifying lens gliding across screen footage with 1.7x magnification inside the clipped rim, subtle surrounding dim, and a short caption tag.'},
  ],
};

export default function MagnifyingLoupe({
  theme: th = 'studio',
  src = null,
  children = null,
  zoom = 1.7,
  radius = 175,
  startX = 0.36,
  startY = 0.26,
  endX = 0.65,
  endY = 0.5,
  caption = '',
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
  const media = src ?? children;

  // Timeline (designDur = 5s).
  const enter = springAt(t, ts(0.1), {damping: 18, stiffness: 135, fps});
  const dimIn = ramp(t, ts(0.08), ts(0.45), easeInOut);
  const glide = ramp(t, ts(0.65), ts(2.45), easeInOut);
  const captionIn = ramp(t, ts(0.5), ts(0.4), easeOutExpo);
  const out = ramp(t, dur - 0.45, 0.45, easeIn);

  const vis = clamp01(enter) * (1 - out);
  const dim = dimIn * (1 - out);

  // Smooth curved glide from start to end in 1920x1080 space.
  const cx = lerp(startX, endX, glide) * 1920;
  const cy = lerp(startY, endY, glide) * 1080 - Math.sin(glide * Math.PI) * 38;

  const D = radius * 2;
  const lensRadius = flat ? theme.radius.pill : 999;
  const lensScale = lerp(0.72, 1, clamp01(enter)) * (1 - out * 0.14);
  const rimWidth = flat ? 2.5 : 3.5;

  return (
    <AbsoluteFill style={{backgroundColor: c.bg, overflow: 'hidden'}}>
      {/* 1920x1080 stage so base footage and magnified lens stay pixel-locked */}
      <div style={{
        position: 'absolute',
        left: (W - 1920 * u) / 2,
        top: (H - 1080 * u) / 2,
        width: 1920,
        height: 1080,
        transform: `scale(${u})`,
        transformOrigin: '0 0',
        overflow: 'hidden',
      }}>
        {/* Base footage */}
        <AbsoluteFill>
          {media ? <Media src={media} /> : <AbsoluteFill style={{background: c.bg2}} />}
        </AbsoluteFill>

        {/* Subtle surrounding dim */}
        <AbsoluteFill style={{backgroundColor: `rgba(0,0,0,${(dim * 0.44).toFixed(3)})`}} />

        {/* Magnifying lens */}
        <div style={{
          position: 'absolute',
          left: cx - radius,
          top: cy - radius,
          width: D,
          height: D,
          borderRadius: lensRadius,
          overflow: 'hidden',
          border: `${rimWidth}px solid ${c.accent}`,
          boxShadow: flat ? 'none' : `${theme.shadow}, 0 0 0 1px rgba(255,255,255,0.12) inset`,
          opacity: vis,
          transform: `scale(${lensScale})`,
          transformOrigin: 'center center',
          backgroundColor: c.bg,
        }}>
          {/* Zoomed footage locked to (cx, cy) */}
          <div style={{
            position: 'absolute',
            left: radius - cx * zoom,
            top: radius - cy * zoom,
            width: 1920,
            height: 1080,
            transform: `scale(${zoom})`,
            transformOrigin: '0 0',
          }}>
            {media ? <Media src={media} /> : <AbsoluteFill style={{background: c.bg2}} />}
          </div>

          {/* Subtle glass sheen + hairline inner ring */}
          {!flat && (
            <div style={{
              position: 'absolute',
              inset: 0,
              borderRadius: lensRadius,
              background: 'linear-gradient(145deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0) 42%, rgba(0,0,0,0.12) 100%)',
              pointerEvents: 'none',
            }} />
          )}

          {/* Subtle zoom factor pill tucked at bottom-center inside rim */}
          <div style={{
            position: 'absolute',
            left: '50%',
            bottom: 14,
            transform: 'translateX(-50%)',
            padding: '4px 12px',
            borderRadius: theme.radius.pill,
            backgroundColor: c.surface,
            border: `${theme.hairline}px solid ${c.line}`,
            ...font(theme, 'label', {fontSize: 16, color: c.accent, whiteSpace: 'nowrap'}),
          }}>
            {zoom.toFixed(1)}×
          </div>
        </div>

        {/* Optional short caption tag anchored cleanly above (or below if near top edge) */}
        {caption && (() => {
          const placeBelow = cy - radius < 92;
          const capTop = placeBelow ? Math.min(1010, cy + radius + 18) : cy - radius - 72;
          return (
            <div style={{
              position: 'absolute',
              left: cx,
              top: capTop,
              transform: `translateX(-50%) translateY(${(1 - captionIn) * 10}px)`,
              opacity: captionIn * vis,
              padding: '10px 22px',
              borderRadius: theme.radius.pill,
              backgroundColor: c.surface,
              border: `${theme.hairline * 1.5}px solid ${c.accent}`,
              boxShadow: theme.shadow,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              maxWidth: 460,
            }}>
              <div style={{width: 9, height: 9, borderRadius: flat ? 0 : 999, backgroundColor: c.accent, flex: 'none'}} />
              <span style={font(theme, 'body', {
                fontSize: 24,
                fontWeight: 700,
                color: c.text,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              })}>
                {caption}
              </span>
            </div>
          );
        })()}
      </div>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <MagnifyingLoupe
      theme={theme}
      zoom={1.7}
      startX={0.34}
      startY={0.28}
      endX={0.7}
      endY={0.62}
      caption="Peak traffic spike"
    >
      <PlaceholderScreen variant="dashboard" mode="dark" />
    </MagnifyingLoupe>
  );
}
