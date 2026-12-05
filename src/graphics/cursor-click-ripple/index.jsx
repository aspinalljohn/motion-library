import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOut, easeInOut, easeOutExpo, easeIn, lerp, clamp01, useTimeScale} from '../../core/motion.js';
import {resolveTheme, font} from '../../themes/index.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'cursor-click-ripple',
  name: 'Cursor Click Ripple',
  category: 'Annotations',
  kind: 'overlay',
  purpose: 'Glides a crisp pointer cursor along an eased curve to a target on screen footage, performs a clean click depress with two expanding ripples, and pops a compact callout pill.',
  whenToUse: 'When walking viewers through a UI step ("click export here", "hit this toggle") so their eye tracks straight to the exact button.',
  avoid: 'Placing the target or callout in the lower-right 25% of the frame, or stacking more than one cursor click at the same time.',
  durationInFrames: 120,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'x1', type: 'number', default: '0.24', description: 'Cursor start X fraction (0..1).'},
    {name: 'y1', type: 'number', default: '0.68', description: 'Cursor start Y fraction (0..1).'},
    {name: 'x2', type: 'number', default: '0.52', description: 'Click target X fraction (0..1).'},
    {name: 'y2', type: 'number', default: '0.32', description: 'Click target Y fraction (0..1).'},
    {name: 'label', type: 'string', default: "'Run workflow'", description: 'Short callout pill text (1–3 words). Empty string hides the pill.'},
    {name: 'clickAt', type: 'number', default: '1.05', description: 'Design-time second when the cursor clicks.'},
    {name: 'calloutSide', type: "'right' | 'left'", default: "'right'", description: 'Which side of the click point the callout pill opens on.'},
  ],
  sources: [
    {creator: 'Motion Library', videoId: 'round3-screen-demo', t: '0:00', seconds: 0, note: 'Smooth SVG pointer cursor gliding along an eased arc to a screen target, depressing on click, firing concentric ripples, and popping a compact callout pill.'},
  ],
};

function quadBezier(p0, p1, p2, t) {
  const mt = 1 - t;
  return mt * mt * p0 + 2 * mt * t * p1 + t * t * p2;
}

export default function CursorClickRipple({
  theme: th = 'studio',
  x1 = 0.24,
  y1 = 0.68,
  x2 = 0.52,
  y2 = 0.32,
  label = 'Run workflow',
  clickAt = 1.05,
  calloutSide = 'right',
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const ts = useTimeScale(4);
  const {width: W, height: H} = useVideoConfig();
  const u = Math.min(W / 1920, H / 1080);
  const flat = theme.shadow === 'none';

  // Timeline (designDur = 4s).
  const tClick = ts(clickAt);
  const moveStart = ts(0.14);
  const moveDur = Math.max(0.25, tClick - moveStart - ts(0.08));
  const moveP = ramp(t, moveStart, moveDur, easeInOut);

  const cursorIn = ramp(t, ts(0.04), ts(0.22), easeOutExpo);
  const out = ramp(t, dur - 0.38, 0.38, easeIn);

  // Curved path in 1920x1080 space.
  const sx = x1 * 1920;
  const sy = y1 * 1080;
  const ex = x2 * 1920;
  const ey = y2 * 1080;
  const cx = (sx + ex) / 2 - (ey - sy) * 0.14;
  const cy = (sy + ey) / 2 - Math.abs(ex - sx) * 0.14;

  const px = quadBezier(sx, cx, ex, moveP);
  const py = quadBezier(sy, cy, ey, moveP);

  // Crisp click depress (0..1..0 pulse over 0.24s).
  const pressPhase = clamp01((t - tClick) / ts(0.24));
  const press = t >= tClick && t <= tClick + ts(0.24) ? Math.sin(pressPhase * Math.PI) : 0;
  const cursorScale = lerp(0.7, 1, cursorIn) * (1 - press * 0.18);

  // Two concentric ripples staggered cleanly.
  const r1 = ramp(t, tClick + ts(0.05), ts(0.88), easeOut);
  const r2 = ramp(t, tClick + ts(0.22), ts(0.95), easeOut);

  // Callout pill pops right after click.
  const pillSpring = springAt(t, tClick + ts(0.16), {damping: 16, stiffness: 190, fps});
  const pillOpacity = clamp01(pillSpring * 1.5) * (1 - out);
  const pillOffsetX = calloutSide === 'left' ? -26 : 38;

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
        {/* Concentric click ripples centered on click tip (ex, ey) */}
        {[
          {p: r1, maxR: 78, sw: 3.5},
          {p: r2, maxR: 122, sw: 2.5},
        ].map((ring, idx) => {
          if (ring.p <= 0 || ring.p >= 1) return null;
          const rad = lerp(10, ring.maxR, ring.p);
          const alpha = (1 - ring.p) * (1 - out);
          return (
            <div key={idx} style={{
              position: 'absolute',
              left: ex - rad,
              top: ey - rad,
              width: rad * 2,
              height: rad * 2,
              borderRadius: flat ? theme.radius.pill : 999,
              border: `${ring.sw}px solid ${c.accent}`,
              opacity: alpha,
              boxShadow: flat ? 'none' : (theme.glow(c.accent) === 'none' ? 'none' : theme.glow(c.accent)),
            }} />
          );
        })}

        {/* Compact callout pill beside click point */}
        {label && pillOpacity > 0.001 && (
          <div style={{
            position: 'absolute',
            left: ex + pillOffsetX,
            top: ey - 28,
            transform: `${calloutSide === 'left' ? 'translateX(-100%) ' : ''}translateY(${(1 - clamp01(pillSpring)) * 12}px) scale(${lerp(0.86, 1, clamp01(pillSpring))})`,
            transformOrigin: calloutSide === 'left' ? 'right center' : 'left center',
            opacity: pillOpacity,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '13px 22px',
            borderRadius: theme.radius.pill,
            backgroundColor: c.surface,
            border: `${flat ? 1.5 : 2}px solid ${c.accent}`,
            boxShadow: theme.shadow,
            maxWidth: 420,
          }}>
            <div style={{
              width: 12,
              height: 12,
              borderRadius: flat ? 0 : 999,
              backgroundColor: c.accent,
              flex: 'none',
            }} />
            <span style={font(theme, 'body', {
              fontSize: 26,
              fontWeight: 700,
              color: c.text,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            })}>
              {label}
            </span>
          </div>
        )}

        {/* SVG pointer cursor (tip at 4, 3 in 48x54 viewBox) */}
        <div style={{
          position: 'absolute',
          left: px - 4,
          top: py - 3,
          opacity: cursorIn * (1 - out),
          transform: `scale(${cursorScale})`,
          transformOrigin: '4px 3px',
          filter: flat ? 'none' : 'drop-shadow(0 8px 16px rgba(0,0,0,0.45))',
        }}>
          <svg width={56} height={64} viewBox="0 0 48 54" style={{display: 'block'}}>
            <path
              d="M4 3 L4 41 L14.5 31.5 L22 47 L28.5 43.8 L21 28.5 L34.5 28.5 Z"
              fill={c.bg}
              stroke={c.text}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <circle cx="5.5" cy="5.5" r="2.5" fill={c.accent} />
          </svg>
        </div>
      </div>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <AbsoluteFill>
      <PlaceholderScreen variant="dashboard" mode="dark" />
      <CursorClickRipple
        theme={theme}
        x1={0.25}
        y1={0.68}
        x2={0.51}
        y2={0.28}
        label="Inspect conversion"
        calloutSide="right"
      />
    </AbsoluteFill>
  );
}
