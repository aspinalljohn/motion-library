import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useFps, ramp, springAt, easeInOut, easeOutExpo, clamp01, lerp} from '../../core/motion.js';
import {resolveTheme, SceneBackground} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderScreen, PlaceholderFace} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'screen-card-pip',
  name: 'Screen Card + Face PiP',
  category: 'Layouts',
  kind: 'wrapper',
  purpose: 'Presents the screen recording as a clean card on a branded dot-grid ground with an accent bar, and keeps a small face cam in a corner that can hop to another corner when it would cover the UI.',
  whenToUse: 'Screen demos where the UI needs most of the frame but your face should stay present. Schedule a corner hop the moment the action moves under the face cam (a button, a reply, a menu in that corner).',
  avoid: 'Hopping more than every few seconds, or hopping without a reason on screen. If the screen needs every pixel, cut to full-frame screen instead.',
  durationInFrames: 240,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'screen', type: 'ReactNode | src', default: 'none', description: 'Screen recording shown in the card (16:9 card, cropped to fill).'},
    {name: 'face', type: 'ReactNode | src', default: 'none', description: 'Face cam for the PiP. Omit to show the card alone.'},
    {name: 'corner', type: "'br' | 'bl' | 'tr' | 'tl'", default: "'br'", description: 'Starting corner of the PiP.'},
    {name: 'corners', type: '{at: number, corner: string}[]', default: '[]', description: 'Corner hops: at (seconds) the PiP slides to corner.'},
    {name: 'hopDur', type: 'number', default: '0.45', description: 'Seconds each corner slide takes.'},
    {name: 'pipWidth', type: 'number', default: '0.16', description: 'PiP width as a share of frame width.'},
    {name: 'pipAspect', type: 'number', default: '0.8', description: 'PiP width / height (0.8 = portrait crop, 1.78 = 16:9).'},
    {name: 'cardScale', type: 'number', default: '0.83', description: 'Card width as a share of frame width.'},
    {name: 'accentBar', type: 'boolean', default: 'true', description: 'Thin accent bar along the bottom edge of the card.'},
    {name: 'dots', type: 'boolean', default: 'true', description: 'Faint dot grid on the ground.'},
    {name: 'animateIn', type: 'boolean', default: 'false', description: 'Card rises in and the PiP pops in at the start.'},
  ],
  sources: [
    {creator: 'Riley Brown', videoId: 'zU0jqYKTgMs', t: '0:22', seconds: 22, note: 'Screen as a large rounded card on a dot-grid ground with a thin coral bar on its bottom edge; small rounded face cam at the side.'},
    {creator: 'Riley Brown', videoId: 'XQfbNtp67OE', t: '0:47', seconds: 47, note: 'Rounded face-cam PiP that hops between corners (bottom-right, bottom-left, top-right) to stay off the UI.'},
  ],
};

const CORNERS = ['br', 'bl', 'tr', 'tl'];

export default function ScreenCardPip({
  theme: th = 'studio', screen, face, corner = 'br', corners = [], hopDur = 0.45, pipWidth = 0.16, pipAspect = 0.8,
  cardScale = 0.83, accentBar = true, dots = true, animateIn = false,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const fps = useFps();
  const {width: W, height: H} = useVideoConfig();

  // Card: 16:9, centred slightly high so the bottom bar has air.
  const cardW = W * Math.max(0.5, Math.min(0.92, cardScale));
  const cardH = cardW * 9 / 16;
  const cardX = (W - cardW) / 2;
  const cardY = (H - cardH) / 2 - H * 0.008;
  const barH = Math.max(4, Math.round(H * 0.006));

  // PiP corner positions (frame margin), overlapping the card's corner.
  const pw = W * pipWidth;
  const ph = pw / pipAspect;
  const m = Math.round(H * 0.045);
  const pos = (k) => ({
    x: k[1] === 'l' ? m : W - m - pw,
    y: k[0] === 't' ? m : H - m - ph,
  });

  // Walk the hop timeline: slide from the previous corner to the next.
  const hops = [...corners].filter((h) => CORNERS.includes(h.corner)).sort((a, b) => a.at - b.at);
  let from = CORNERS.includes(corner) ? corner : 'br';
  let p = pos(from);
  let moving = 0;
  for (const h of hops) {
    if (t < h.at) break;
    const k = ramp(t, h.at, hopDur, easeInOut);
    const a = pos(from);
    const b = pos(h.corner);
    p = {x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k)};
    const u = clamp01((t - h.at) / hopDur);
    moving = u < 1 ? Math.sin(Math.PI * u) * Math.min(1, Math.hypot(b.x - a.x, b.y - a.y) / 600) : 0;
    from = h.corner;
  }

  const cardIn = animateIn ? ramp(t, 0, 0.6, easeOutExpo) : 1;
  const pipIn = animateIn ? Math.min(1, springAt(t, 0.25, {damping: 20, stiffness: 170, fps})) : 1;

  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <SceneBackground theme={theme} />
      {dots && (
        <AbsoluteFill style={{
          backgroundImage: `radial-gradient(circle, ${c.line} 1.6px, transparent 2px)`,
          backgroundSize: '34px 34px', backgroundPosition: '17px 17px', opacity: 0.85,
          maskImage: 'radial-gradient(ellipse 85% 85% at 50% 50%, #000 55%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 85% 85% at 50% 50%, #000 55%, transparent 100%)',
        }} />
      )}

      <div style={{
        position: 'absolute', left: cardX, top: cardY, width: cardW, height: cardH,
        borderRadius: theme.radius.card, overflow: 'hidden', background: c.bg2, boxShadow: theme.shadow,
        opacity: cardIn, transform: `translateY(${(1 - cardIn) * 40}px) scale(${lerp(0.97, 1, cardIn)})`,
      }}>
        {screen ? <Media src={screen} /> : null}
        {accentBar && <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: barH, background: c.accent, boxShadow: theme.glow(c.accent) === 'none' ? 'none' : `0 0 16px ${c.accent}`}} />}
        <div style={{position: 'absolute', inset: 0, borderRadius: theme.radius.card, border: `${theme.hairline}px solid ${c.line}`, pointerEvents: 'none'}} />
      </div>

      {face && (
        <div style={{
          position: 'absolute', left: p.x, top: p.y, width: pw, height: ph,
          borderRadius: theme.radius.card, overflow: 'hidden', background: c.bg2,
          boxShadow: theme.shadow === 'none' ? 'none' : '0 18px 44px rgba(0,0,0,.5)',
          transform: `scale(${pipIn})`, transformOrigin: `${from[1] === 'l' ? 'left' : 'right'} ${from[0] === 't' ? 'top' : 'bottom'}`,
          filter: moving > 0.05 ? `blur(${(moving * 3).toFixed(2)}px)` : 'none',
        }}>
          <Media src={face} />
          <div style={{position: 'absolute', inset: 0, borderRadius: theme.radius.card, border: `${Math.max(2, theme.hairline * 2)}px solid ${c.line}`, pointerEvents: 'none'}} />
        </div>
      )}
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <ScreenCardPip
      theme={theme}
      animateIn
      screen={<PlaceholderScreen variant="dashboard" />}
      face={<PlaceholderFace />}
      corner="br"
      corners={[{at: 2.25, corner: 'bl'}, {at: 5.45, corner: 'tr'}]}
    />
  );
}
