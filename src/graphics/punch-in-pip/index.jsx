import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, ramp, easeInOut, clamp01, lerp} from '../../core/motion.js';
import {resolveTheme, SceneBackground} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderScreen, PlaceholderFace} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'punch-in-pip',
  name: 'Punch-In + Face PiP',
  category: 'Layouts',
  kind: 'wrapper',
  purpose: 'Zooms the viewer straight into the part of the screen that matters: from the screen + face side-panel layout, the screen grows to full frame and punches in 2-3x on one spot while the face shrinks to a corner PiP, holds, then eases back.',
  whenToUse: 'When you point at something small: a setting, a model picker, one line of a reply, a number in a table ("see this here"). Set focus on that spot and outAt to when you move on.',
  avoid: 'Chaining punch-ins back to back, or zooming on a region that moves (scrolling) during the hold. Keep scale at 3x or below so text stays sharp.',
  durationInFrames: 180,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'screen', type: 'ReactNode | src', default: 'none', description: 'Screen (or phone) recording.'},
    {name: 'face', type: 'ReactNode | src', default: 'none', description: 'Face cam: side panel, then corner PiP while zoomed.'},
    {name: 'device', type: "'screen' | 'phone'", default: "'screen'", description: 'screen = desktop recording in the left panel; phone = recording in a drawn phone in the left third.'},
    {name: 'at', type: 'number', default: '1.2', description: 'Seconds when the punch-in starts.'},
    {name: 'outAt', type: 'number', default: 'duration - 1.6', description: 'Seconds when it eases back out.'},
    {name: 'focus', type: '{x: number, y: number}', default: '{x: 0.5, y: 0.5}', description: 'Point to zoom on, 0-1 across and down the recording.'},
    {name: 'scale', type: 'number', default: '2.4', description: 'Zoom factor relative to the base layout (2 to 3).'},
    {name: 'inDur', type: 'number', default: '0.55', description: 'Seconds to punch in.'},
    {name: 'outDur', type: 'number', default: '0.6', description: 'Seconds to ease back.'},
    {name: 'motionBlur', type: 'number', default: '2', description: 'Peak blur (px) on the screen while it moves. 0 for none.'},
    {name: 'split', type: 'number', default: '0.7', description: 'Base layout: share of width for the screen (match screen-sidebar).'},
  ],
  sources: [
    {creator: 'Alex Finn', videoId: 'f_NfbjaSJ-k', t: '2:25', seconds: 145, note: 'From phone-left / face-right, the recording scales 2-3x onto a UI region filling the frame while the face drops to a rounded bottom-right PiP; holds 2-6 s, then zooms back out to the split.'},
  ],
};

const lerpRect = (a, b, k) => ({x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), w: lerp(a.w, b.w, k), h: lerp(a.h, b.h, k)});
const box = (r) => ({position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h});

// Drawn phone (rounded in every skin: it depicts hardware, not UI).
function Device({w, h, children}) {
  const rOuter = w * 0.145;
  const rim = Math.max(10, w * 0.032);
  return (
    <div style={{position: 'relative', width: w, height: h, borderRadius: rOuter, background: 'linear-gradient(145deg,#2a2c31,#0c0d10 40%,#16171b)', padding: rim, boxShadow: '0 30px 70px rgba(0,0,0,.45)'}}>
      <div style={{position: 'absolute', inset: 1.5, borderRadius: rOuter - 1.5, border: '1.5px solid rgba(255,255,255,.16)'}} />
      <div style={{position: 'relative', width: '100%', height: '100%', borderRadius: rOuter - rim, overflow: 'hidden', background: '#000'}}>
        {children}
        <div style={{position: 'absolute', left: '50%', top: h * 0.016, width: w * 0.29, height: w * 0.08, borderRadius: 999, background: '#000', transform: 'translateX(-50%)'}} />
      </div>
    </div>
  );
}

export default function PunchInPip({
  theme: th = 'studio', screen, face, device = 'screen', at = 1.2, outAt, focus = {x: 0.5, y: 0.5}, scale = 2.4,
  inDur = 0.55, outDur = 0.6, motionBlur = 2, split = 0.7,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const {width: W, height: H} = useVideoConfig();
  const phone = device === 'phone';
  const margin = 28;
  const gap = 24;

  // Base layout.
  let B; // recording rect
  let panel; // face panel rect
  if (phone) {
    const regionW = W * 0.34;
    const ph = H * 0.9;
    const pw = ph * 0.47;
    B = {x: regionW / 2 - pw / 2, y: (H - ph) / 2, w: pw, h: ph};
    panel = {x: regionW, y: margin, w: W - regionW - margin, h: H - margin * 2};
  } else {
    const sp = Math.max(0.5, Math.min(0.85, split));
    const sw = W * sp - margin - gap / 2;
    B = {x: margin, y: margin, w: sw, h: H - margin * 2};
    panel = {x: margin + sw + gap, y: margin, w: W - margin * 2 - gap - sw, h: H - margin * 2};
  }
  const pipW = W * 0.22;
  const pipH = pipW * 0.75;
  const pm = Math.round(H * 0.04);
  const pip = {x: W - pm - pipW, y: H - pm - pipH, w: pipW, h: pipH};
  const full = {x: 0, y: 0, w: W, h: H};

  // Timing that survives a short Sequence.
  const start = Math.max(0, Math.min(at, dur * 0.3));
  let outStart = outAt ?? dur - 1.6;
  outStart = Math.max(start + inDur + 0.2, Math.min(outStart, dur - outDur));
  const zIn = ramp(t, start, inDur, easeInOut);
  const zOut = ramp(t, outStart, outDur, easeInOut);
  const z = Math.min(zIn, 1 - zOut);
  const uIn = clamp01((t - start) / inDur);
  const uOut = clamp01((t - outStart) / outDur);
  const moving = (uIn > 0 && uIn < 1 ? Math.sin(Math.PI * uIn) : 0) + (uOut > 0 && uOut < 1 ? Math.sin(Math.PI * uOut) : 0);

  // Camera: geometric scale, focus point travels to frame centre (clamped so
  // a large recording never shows its edge).
  const fx = clamp01(focus?.x ?? 0.5);
  const fy = clamp01(focus?.y ?? 0.5);
  const S = Math.max(1, scale);
  const s = Math.pow(S, z);
  const endLeft = (() => {
    const cw = B.w * S;
    const l = W / 2 - fx * cw;
    return cw >= W ? Math.min(0, Math.max(W - cw, l)) : l;
  })();
  const endTop = (() => {
    const ch = B.h * S;
    const tp = H / 2 - fy * ch;
    return ch >= H ? Math.min(0, Math.max(H - ch, tp)) : tp;
  })();
  const P0 = {x: B.x + fx * B.w, y: B.y + fy * B.h};
  const P1 = {x: endLeft + fx * B.w * S, y: endTop + fy * B.h * S};
  const px = lerp(P0.x, P1.x, z);
  const py = lerp(P0.y, P1.y, z);
  const contentX = px - fx * B.w * s;
  const contentY = py - fy * B.h * s;

  // Viewport (clip): screen panel grows to full frame; phone never clips.
  const V = phone ? full : lerpRect(B, full, z);
  const vRadius = phone ? 0 : theme.radius.card * (1 - z);
  const faceR = lerpRect(panel, pip, z);
  const blurPx = motionBlur * Math.min(1, moving);

  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <SceneBackground theme={theme} />
      <div style={{
        ...box(V), overflow: 'hidden', borderRadius: vRadius, background: phone ? 'transparent' : c.bg2,
        boxShadow: phone ? 'none' : theme.shadow,
      }}>
        <div style={{
          position: 'absolute', left: contentX - V.x, top: contentY - V.y, width: B.w, height: B.h,
          transform: `scale(${s})`, transformOrigin: '0 0',
          filter: blurPx > 0.2 ? `blur(${(blurPx / Math.max(1, s * 0.6)).toFixed(2)}px)` : 'none',
        }}>
          {phone
            ? <Device w={B.w} h={B.h}>{screen ? <Media src={screen} /> : null}</Device>
            : <AbsoluteFill>{screen ? <Media src={screen} /> : null}</AbsoluteFill>}
        </div>
        {!phone && <div style={{position: 'absolute', inset: 0, borderRadius: vRadius, border: `${theme.hairline}px solid ${c.line}`, opacity: 1 - z}} />}
      </div>
      {face && (
        <div style={{
          ...box(faceR), overflow: 'hidden', borderRadius: theme.radius.card, background: c.bg2,
          boxShadow: theme.shadow === 'none' ? 'none' : z > 0.5 ? '0 18px 44px rgba(0,0,0,.55)' : theme.shadow,
        }}>
          <Media src={face} />
          <div style={{position: 'absolute', inset: 0, borderRadius: theme.radius.card, border: `${theme.hairline * (1 + z)}px solid ${c.line}`}} />
        </div>
      )}
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <PunchInPip
      theme={theme}
      screen={<PlaceholderScreen variant="dashboard" />}
      face={<PlaceholderFace />}
      at={1.55}
      focus={{x: 0.6, y: 0.17}}
      scale={2.1}
    />
  );
}
