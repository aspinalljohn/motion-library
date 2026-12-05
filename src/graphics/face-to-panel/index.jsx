import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, ramp, easeOut, easeInOut, clamp01, lerp} from '../../core/motion.js';
import {resolveTheme, SceneBackground} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderScreen, PlaceholderFace} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'face-to-panel',
  name: 'Face to Panel',
  category: 'Layouts',
  kind: 'wrapper',
  purpose: 'Moves you from talking head into the demo without a hard cut: the full-frame face cam blurs as it shrinks and slides into a side panel (or corner PiP) while the screen appears behind it, then lands sharp.',
  whenToUse: 'The line where you hand off to the screen: "let me show you", "here it is", "open it up". Use reverse when you step back out of the demo to talk to camera.',
  avoid: 'Using it on every screen cut; once per demo block is plenty. Not for jumps between two screens.',
  durationInFrames: 120,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'face', type: 'ReactNode | src', default: 'none', description: 'Face cam (starts full frame).'},
    {name: 'screen', type: 'ReactNode | src', default: 'none', description: 'Screen recording revealed behind.'},
    {name: 'at', type: 'number', default: '1.2', description: 'Seconds when the move starts (pulled earlier if the Sequence is short).'},
    {name: 'moveDur', type: 'number', default: '0.5', description: 'Seconds the move takes.'},
    {name: 'target', type: "'panel' | 'pip'", default: "'panel'", description: 'panel = tall portrait panel on the right with the screen left; pip = rounded bottom-right PiP over a full-frame screen.'},
    {name: 'reverse', type: 'boolean', default: 'false', description: 'Run the other way: start in the layout, face grows back to full frame.'},
    {name: 'blur', type: 'number', default: '26', description: 'Peak motion blur (px) on the face while it travels.'},
    {name: 'split', type: 'number', default: '0.7', description: 'Panel target: share of width for the screen (match screen-sidebar).'},
    {name: 'gap', type: 'number', default: '24', description: 'Panel target: pixels between screen and face.'},
    {name: 'margin', type: 'number', default: '28', description: 'Panel target: ground around the panels.'},
  ],
  sources: [
    {creator: 'Alex Finn', videoId: 'JxjTNU_nNI8', t: '0:15', seconds: 15, note: 'Full-frame face cam, heavily motion-blurred, scales down and slides right into a portrait side panel in ~0.5 s while the screen appears behind; lands sharp.'},
  ],
};

const rect = (r) => ({left: r.x, top: r.y, width: r.w, height: r.h});
const lerpRect = (a, b, k) => ({x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), w: lerp(a.w, b.w, k), h: lerp(a.h, b.h, k)});

export default function FaceToPanel({
  theme: th = 'studio', face, screen, at = 1.2, moveDur = 0.5, target = 'panel', reverse = false, blur = 26,
  split = 0.7, gap = 24, margin = 28,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const {width: W, height: H} = useVideoConfig();
  const pip = target === 'pip';

  // Target layout (identical maths to screen-sidebar so the two chain).
  const sp = Math.max(0.5, Math.min(0.85, split));
  const screenW = W * sp - margin - gap / 2;
  const panelRect = {x: margin + screenW + gap, y: margin, w: W - margin * 2 - gap - screenW, h: H - margin * 2};
  const pipW = W * 0.2;
  const pipH = pipW * 0.75;
  const pm = Math.round(H * 0.045);
  const pipRect = {x: W - pm - pipW, y: H - pm - pipH, w: pipW, h: pipH};
  const full = {x: 0, y: 0, w: W, h: H};
  const end = pip ? pipRect : panelRect;
  const screenRect = pip ? full : {x: margin, y: margin, w: screenW, h: H - margin * 2};

  // Timing survives a short Sequence.
  const start = Math.max(0, Math.min(at, dur - moveDur - 0.3));
  const u = clamp01((t - start) / moveDur);
  const kLin = reverse ? 1 - u : u;
  // Ease-out arrival into the layout; ease-in-out on the way back to full frame.
  const k = reverse ? 1 - easeInOut(u) : easeOut(u);
  const r = lerpRect(full, end, k);

  // Blur peaks mid-travel and is gone by the landing.
  const travel = Math.sin(Math.PI * clamp01(u * 1.08));
  const faceBlur = u > 0 && u < 1 ? travel * blur : 0;
  const screenK = clamp01(kLin * 1.6);
  const radius = theme.radius.card * k;

  return (
    <AbsoluteFill style={{overflow: 'hidden', backgroundColor: c.bg}}>
      <AbsoluteFill style={{opacity: screenK}}>
        <SceneBackground theme={theme} />
        <div style={{
          position: 'absolute', ...rect(screenRect), overflow: 'hidden', background: c.bg2,
          borderRadius: pip ? 0 : theme.radius.card, boxShadow: pip ? 'none' : theme.shadow,
          transform: `scale(${lerp(1.04, 1, easeOut(screenK))})`,
        }}>
          {screen ? <Media src={screen} /> : null}
          {!pip && <div style={{position: 'absolute', inset: 0, borderRadius: theme.radius.card, border: `${theme.hairline}px solid ${c.line}`}} />}
        </div>
      </AbsoluteFill>
      <div style={{
        position: 'absolute', ...rect(r), overflow: 'hidden', borderRadius: radius, background: c.bg2,
        boxShadow: k > 0.02 ? (pip && theme.shadow !== 'none' ? '0 18px 44px rgba(0,0,0,.5)' : theme.shadow) : 'none',
        filter: faceBlur > 0.3 ? `blur(${faceBlur.toFixed(2)}px)` : 'none',
      }}>
        {face ? <Media src={face} /> : null}
        {k > 0.02 && <div style={{position: 'absolute', inset: 0, borderRadius: radius, border: `${theme.hairline * (pip ? 2 : 1)}px solid ${c.line}`, opacity: k}} />}
      </div>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <FaceToPanel theme={theme} at={1.0} face={<PlaceholderFace />} screen={<PlaceholderScreen variant="doc" />} />
  );
}
