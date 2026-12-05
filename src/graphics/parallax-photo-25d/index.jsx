import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOutExpo, easeIn, clamp01, lerp, useTimeScale} from '../../core/motion.js';
import {resolveTheme, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderClip, PlaceholderFace} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'parallax-photo-25d',
  name: 'Parallax Photo 2.5D',
  category: 'Layouts',
  kind: 'wrapper',
  purpose: 'Multi-plane 2.5D documentary frame that separates a softly blurred drifting backdrop from a crisply framed foreground subject with opposite-rate parallax, registration ticks, and a top-left editorial caption.',
  whenToUse: 'When holding on a still photo, case-study visual, or presenter cutaway for 3–5 seconds and giving it restrained documentary depth instead of a flat Ken Burns zoom.',
  avoid: 'Dense UI screenshots that need full-screen legibility (use a screen layout instead) or fast cuts under 1.5 seconds.',
  durationInFrames: 150,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'background', type: 'string | ReactNode', default: 'null', description: 'Backdrop media URL or React node (falls back to src).'},
    {name: 'foreground', type: 'string | ReactNode', default: 'null', description: 'Foreground subject media URL or React node (falls back to src).'},
    {name: 'src', type: 'string | ReactNode', default: 'null', description: 'Single media source used for both planes when background/foreground are omitted.'},
    {name: 'caption', type: 'string', default: "''", description: 'Optional short uppercase kicker in the top-left editorial strip.'},
    {name: 'title', type: 'string', default: "''", description: 'Optional short headline in the top-left editorial strip.'},
    {name: 'direction', type: "'push' | 'pull'", default: "'push'", description: 'Parallax drift direction.'},
  ],
  sources: [
    {creator: 'Documentary reference', videoId: 'round3-documentary', t: '0:00', seconds: 0, note: 'Multi-plane 2.5D documentary frame separating blurred drifting backdrop from crisply framed foreground subject with opposite-rate parallax, registration ticks, and editorial caption strip.'},
  ],
};

function CornerTicks({w, h, color, size = 24, thickness = 2.5, inset = -18}) {
  const corners = [
    {left: inset, top: inset, borderTop: `${thickness}px solid ${color}`, borderLeft: `${thickness}px solid ${color}`},
    {right: inset, top: inset, borderTop: `${thickness}px solid ${color}`, borderRight: `${thickness}px solid ${color}`},
    {left: inset, bottom: inset, borderBottom: `${thickness}px solid ${color}`, borderLeft: `${thickness}px solid ${color}`},
    {right: inset, bottom: inset, borderBottom: `${thickness}px solid ${color}`, borderRight: `${thickness}px solid ${color}`},
  ];
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: w, height: h, pointerEvents: 'none'}}>
      {corners.map((s, i) => (
        <div key={i} style={{position: 'absolute', width: size, height: size, ...s}} />
      ))}
    </div>
  );
}

export default function ParallaxPhoto25D({
  theme: th = 'studio',
  background = null,
  foreground = null,
  src = null,
  caption = '',
  title = '',
  direction = 'push',
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const ts = useTimeScale(5);
  const {width: W, height: H} = useVideoConfig();
  const u = Math.min(W / 1920, H / 1080);

  const bgMedia = background ?? src;
  const fgMedia = foreground ?? src;

  const prog = clamp01(t / Math.max(dur, 0.01));
  const dir = direction === 'pull' ? -1 : 1;

  const cardIn = springAt(t, ts(0.06), {damping: 22, stiffness: 120, fps});
  const captionIn = ramp(t, ts(0.2), ts(0.45), easeOutExpo);
  const ticksIn = ramp(t, ts(0.28), ts(0.42), easeOutExpo);
  const out = ramp(t, dur - 0.35, 0.35, easeIn);

  // Opposite-rate multi-plane transforms.
  const bgScale = lerp(1.18, 1.11, prog);
  const bgX = lerp(-26 * dir, 26 * dir, prog);
  const bgY = lerp(10, -10, prog);

  const fgScale = lerp(0.95, 1.045, prog) * lerp(0.96, 1, clamp01(cardIn));
  const fgX = lerp(28 * dir, -28 * dir, prog);
  const fgY = lerp(12, -10, prog) + (1 - cardIn) * 28;
  const innerMediaScale = lerp(1.07, 1.01, prog);

  const tickX = lerp(40 * dir, -40 * dir, prog);
  const tickY = lerp(16, -14, prog);

  const frameW = 940;
  const frameH = 660;
  const frameX = (1920 - frameW) / 2 + 80;
  const frameY = (1080 - frameH) / 2 + 24;

  return (
    <AbsoluteFill style={{backgroundColor: c.bg, overflow: 'hidden'}}>
      <AbsoluteFill style={{opacity: 1 - out}}>
        {/* Plane 1: Blurred drifting backdrop */}
        <AbsoluteFill style={{
          transform: `translate3d(${bgX * u}px, ${bgY * u}px, 0) scale(${bgScale})`,
          filter: 'blur(18px) brightness(0.58) saturate(0.88)',
        }}>
          <Media src={bgMedia} fit="cover" />
        </AbsoluteFill>

        {/* Atmospheric vignette + subtle tinted wash */}
        <AbsoluteFill style={{
          background: `radial-gradient(ellipse 78% 72% at 54% 52%, transparent 32%, ${c.bg} 100%)`,
          opacity: 0.72,
        }} />

        {/* 1920x1080 design-space foreground planes */}
        <div style={{
          position: 'absolute', left: (W - 1920 * u) / 2, top: (H - 1080 * u) / 2,
          width: 1920, height: 1080, transform: `scale(${u})`, transformOrigin: '0 0',
        }}>
          {/* Plane 2: Foreground subject card */}
          <div style={{
            position: 'absolute', left: frameX, top: frameY, width: frameW, height: frameH,
            transform: `translate3d(${fgX}px, ${fgY}px, 0) scale(${fgScale})`,
            opacity: clamp01(cardIn * 2),
          }}>
            <div style={{
              position: 'relative', width: '100%', height: '100%',
              borderRadius: theme.radius.card,
              overflow: 'hidden',
              border: `${theme.hairline * 2}px solid ${c.line}`,
              boxShadow: theme.shadow,
              background: c.surface,
            }}>
              <AbsoluteFill style={{transform: `scale(${innerMediaScale})`}}>
                <Media src={fgMedia} fit="cover" />
              </AbsoluteFill>
              {/* Subtle inner rim */}
              <AbsoluteFill style={{
                borderRadius: theme.radius.card,
                boxShadow: `inset 0 0 0 ${theme.hairline}px ${c.line}`,
                pointerEvents: 'none',
              }} />
            </div>
          </div>

          {/* Plane 3: Floating registration ticks (fastest parallax layer) */}
          <div style={{
            position: 'absolute', left: frameX, top: frameY, width: frameW, height: frameH,
            transform: `translate3d(${tickX}px, ${tickY}px, 0) scale(${fgScale})`,
            opacity: ticksIn * 0.9,
            pointerEvents: 'none',
          }}>
            <CornerTicks w={frameW} h={frameH} color={c.accent} size={32} thickness={3.5} inset={-22} />
          </div>

          {/* Top-left editorial caption strip */}
          {(caption || title) && (
            <div style={{
              position: 'absolute', left: 76, top: 68, maxWidth: 680,
              opacity: captionIn,
              transform: `translate3d(${(1 - captionIn) * -24}px, 0, 0)`,
              display: 'flex', alignItems: 'stretch', gap: 18,
              padding: '18px 26px',
              borderRadius: theme.radius.card,
              background: `linear-gradient(${c.surface}, ${c.surface}), ${c.bg}`,
              border: `${theme.hairline}px solid ${c.line}`,
              boxShadow: theme.shadow,
            }}>
              <div style={{
                width: 4, borderRadius: theme.radius.small > 0 ? 2 : 0,
                background: c.accent, flex: 'none',
              }} />
              <div style={{minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6}}>
                {caption && (
                  <div style={font(theme, 'label', {
                    fontSize: 17, color: c.accent, whiteSpace: 'nowrap',
                    overflow: 'hidden', textOverflow: 'ellipsis',
                  })}>
                    {caption}
                  </div>
                )}
                {title && (
                  <div style={font(theme, 'display', {
                    fontSize: 34, lineHeight: 1.12, color: c.text,
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                  })}>
                    {title}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <ParallaxPhoto25D
      theme={theme}
      background={<PlaceholderClip index={2} />}
      foreground={<PlaceholderFace />}
      caption="FIELD NOTE 03"
      title="One operator, four agents"
    />
  );
}
