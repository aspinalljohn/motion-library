import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOut, easeInOut, easeIn, lerp, useTimeScale} from '../../core/motion.js';
import {resolveTheme, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'proof-card',
  name: 'Proof Card',
  category: 'Cards & proof',
  kind: 'wrapper',
  purpose: 'Drops a screenshot or clip on top of what is already on screen: it grows from a small offset card to most of the frame, settles, holds, then shrinks away. The proof arrives without leaving the scene.',
  whenToUse: 'On "look at this", "here is what it built", "this is the result": when you show evidence over your canvas, slides or screen recording. Set source to say where it came from.',
  avoid: 'Long holds of dense screenshots nobody can read; crop or zoom the media first. One card at a time.',
  durationInFrames: 150,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'media', type: 'ReactNode | src', default: 'none', description: 'The screenshot, image or clip shown on the card (rendered at frame size, then scaled, so UI keeps its proportions).'},
    {name: 'source', type: 'string', default: "''", description: 'Optional chip above the card (1 to 3 words, e.g. "Live run").'},
    {name: 'from', type: "'left' | 'right' | 'bottom'", default: "'left'", description: 'Where the card grows from and shrinks back to.'},
    {name: 'size', type: 'number', default: '0.7', description: 'Settled card width as a fraction of the frame.'},
    {name: 'children', type: 'ReactNode | src', default: 'none', description: 'Background footage the card lands on (canvas, slides, screen). Stays visible, slightly dimmed.'},
  ],
  sources: [
    {creator: 'Alex Finn', videoId: 'QmOVQ-xOwXw', t: '6:40', seconds: 400, note: 'Browser screenshot grows from small and offset-left to about 70% of the frame over the whiteboard, with a slight settle; the board stays visible.'},
  ],
};

const ORIGINS = {
  left: {x: 0.2, y: 0.55},
  right: {x: 0.8, y: 0.55},
  bottom: {x: 0.5, y: 0.92},
};

export default function ProofCard({theme: th = 'studio', media = null, source = '', from = 'left', size = 0.7, children}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const ts = useTimeScale(5);
  const {width: W, height: H} = useVideoConfig();
  const u = Math.min(W / 1920, H / 1080);
  const o = ORIGINS[from] || ORIGINS.left;

  // In: damped spring (small settle, no bounce). Out: ease back to origin.
  const inAt = ts(0.1);
  const grow = springAt(t, inAt, {damping: 13, stiffness: 70, fps});
  const outDur = Math.min(0.55, dur * 0.25);
  const shrink = ramp(t, dur - outDur, outDur, easeInOut);
  const p = grow * (1 - shrink);
  const alpha = Math.min(ramp(t, inAt, ts(0.18), easeOut), 1 - ramp(t, dur - outDur * 0.5, outDur * 0.5, easeIn));

  const s0 = 0.16;
  const s1 = Math.max(0.2, Math.min(0.95, size));
  const s = lerp(s0, s1, p);
  const cx = lerp(o.x * W, W / 2, p);
  const cy = lerp(o.y * H, H * 0.52, p);
  const cardW = W * s;
  const cardH = H * s;
  const left = cx - cardW / 2;
  const top = cy - cardH / 2;

  const dim = 0.32 * Math.min(1, grow) * (1 - shrink);
  const chipIn = ramp(t, ts(0.55), ts(0.4), easeOut) * (1 - ramp(t, dur - outDur - 0.15, 0.2, easeIn));

  return (
    <AbsoluteFill style={{backgroundColor: c.bg, overflow: 'hidden'}}>
      <AbsoluteFill>
        {children ? <Media src={children} /> : <AbsoluteFill style={{background: c.bg2}} />}
      </AbsoluteFill>
      <AbsoluteFill style={{backgroundColor: c.bg, opacity: dim}} />

      {/* Shadow lives on its own layer so it is not scaled with the card. */}
      {theme.shadow !== 'none' && (
        <div style={{position: 'absolute', left, top, width: cardW, height: cardH, borderRadius: theme.radius.card, boxShadow: theme.shadow, opacity: alpha * 0.9}} />
      )}
      {/* Card: media is laid out at full frame size and scaled, so screenshots keep their proportions. */}
      <div style={{
        position: 'absolute', left, top, width: W, height: H, transformOrigin: '0 0', transform: `scale(${s})`,
        opacity: alpha, borderRadius: theme.radius.card / s, overflow: 'hidden', background: c.surface2,
        border: `${theme.hairline / s}px solid ${c.line}`,
      }}>
        {media != null && <Media src={media} />}
      </div>

      {source && (
        <div style={{
          position: 'absolute', left, top: top - 64 * u, height: 46 * u, opacity: chipIn,
          transform: `translateY(${(1 - chipIn) * 10 * u}px)`,
          display: 'flex', alignItems: 'center', gap: 12 * u, padding: `0 ${20 * u}px`,
          borderRadius: theme.radius.pill, background: c.surface, border: `${theme.hairline}px solid ${c.line}`,
        }}>
          <div style={{width: 10 * u, height: 10 * u, borderRadius: theme.radius.pill > 10 ? '50%' : 0, background: c.accent}} />
          <div style={font(theme, 'label', {fontSize: 18 * u, color: c.text, whiteSpace: 'nowrap', maxWidth: 520 * u, overflow: 'hidden', textOverflow: 'ellipsis'})}>{source}</div>
        </div>
      )}
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <ProofCard theme={theme} media={<PlaceholderScreen variant="dashboard" />} source="Live run" from="left">
      <PlaceholderScreen variant="doc" mode="light" seed={9} />
    </ProofCard>
  );
}
