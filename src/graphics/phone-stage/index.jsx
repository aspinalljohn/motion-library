import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, ramp, easeInOut, easeOutExpo, lerp} from '../../core/motion.js';
import {resolveTheme} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderPhone, PlaceholderFace} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'phone-stage',
  name: 'Phone Stage',
  category: 'Layouts',
  kind: 'wrapper',
  purpose: 'Puts a phone screen recording inside a drawn device on a soft branded ribbon wallpaper, and punches in on one band of the UI (the bezel crops off frame) so a small mobile detail becomes readable, then eases back.',
  whenToUse: 'Any mobile app demo. Add a zoom when you say "look at this", "right here", or read a reply or a setting aloud. Use layout "split" for long mobile walkthroughs where your face carries the explanation.',
  avoid: 'Zooming more than once every few seconds, or on a band with nothing to read. Not for desktop recordings (use screen-card-pip or punch-in-pip).',
  durationInFrames: 180,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'phone', type: 'ReactNode | src', default: 'none', description: 'Phone screen recording (portrait, cropped to the device screen).'},
    {name: 'face', type: 'ReactNode | src', default: 'none', description: 'Optional face cam: bottom-right PiP in "stage", large right panel in "split".'},
    {name: 'layout', type: "'stage' | 'split'", default: "'stage'", description: 'stage = phone centred on the wallpaper; split = phone in the left third, face large on the right.'},
    {name: 'zooms', type: '{at: number, dur: number, focusY: number, scale: number}[]', default: '[]', description: 'Punch-ins: at (s) start, dur (s) hold, focusY 0-1 down the phone, scale (1.4 to 2.2).'},
    {name: 'zoomIn', type: 'number', default: '0.45', description: 'Seconds to punch in.'},
    {name: 'zoomOut', type: 'number', default: '0.6', description: 'Seconds to ease back.'},
    {name: 'phoneHeight', type: 'number', default: '0.88', description: 'Device height as a share of frame height.'},
    {name: 'animateIn', type: 'boolean', default: 'false', description: 'Phone rises in from below at the start.'},
  ],
  sources: [
    {creator: 'Riley Brown', videoId: 'd9DXwtHdqgw', t: '0:42', seconds: 42, note: 'Phone in a black bezel centred on a blurred diagonal-ribbon gradient; punches to ~1.3-1.6x on the relevant UI band (~0.4 s ease), holds, eases back. Small face PiP bottom-right.'},
    {creator: 'Alex Finn', videoId: 'f_NfbjaSJ-k', t: '0:02', seconds: 2, note: 'Phone in a rounded bezel on the left third, face cam large on the right.'},
  ],
};

// Soft diagonal ribbons in the skin's colours, blurred, with a slow drift.
function RibbonWallpaper({theme, t, dim = 0}) {
  const c = theme.colors;
  const neutral = !!theme.neutral;
  const bands = neutral
    ? [[c.bg, 1.3], [c.surface2, 1], ['#3a3d44', 0.8], [c.bg2, 1.2], [c.accent2, 0.5], [c.bg, 1], [c.accent, 0.16], [c.surface2, 1.1], [c.bg2, 1.2]]
    : [[c.bg, 1.1], [c.accent2, 0.7], [c.bg2, 1], [c.text, 0.45], [c.surface2, 1], [c.accent, 0.55], [c.bg, 1.2], [c.accent2, 0.6], [c.bg2, 1.1]];
  return (
    <AbsoluteFill style={{background: c.bg, overflow: 'hidden'}}>
      <div style={{
        position: 'absolute', left: '-40%', top: '-60%', width: '180%', height: '220%',
        display: 'flex', transform: `rotate(-34deg) translateX(${t * 10}px)`, filter: 'blur(38px)', opacity: 0.9,
      }}>
        {bands.map(([col, w], i) => (
          <div key={i} style={{flex: w, background: `linear-gradient(90deg, ${col} 0%, ${col} 55%, rgba(0,0,0,.35) 100%)`, opacity: neutral ? 1 : 0.92}} />
        ))}
      </div>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 70% 80% at 50% 50%, transparent 40%, rgba(0,0,0,.45) 100%)', opacity: 0.8}} />
      {dim > 0 && <AbsoluteFill style={{background: `rgba(0,0,0,${dim})`}} />}
    </AbsoluteFill>
  );
}

// Drawn device: dark rounded body, rim highlight, inset screen, dynamic island.
// Corners stay rounded in every skin because this depicts hardware, not UI.
function Device({w, h, children, shadow}) {
  const rOuter = w * 0.145;
  const rim = Math.max(10, w * 0.032);
  return (
    <div style={{position: 'relative', width: w, height: h, borderRadius: rOuter, background: 'linear-gradient(145deg,#2a2c31,#0c0d10 40%,#16171b)', boxShadow: shadow, padding: rim}}>
      <div style={{position: 'absolute', inset: 1.5, borderRadius: rOuter - 1.5, border: '1.5px solid rgba(255,255,255,.16)', pointerEvents: 'none'}} />
      <div style={{position: 'relative', width: '100%', height: '100%', borderRadius: rOuter - rim, overflow: 'hidden', background: '#000'}}>
        {children}
        <div style={{position: 'absolute', left: '50%', top: h * 0.016, width: w * 0.29, height: w * 0.08, borderRadius: 999, background: '#000', transform: 'translateX(-50%)'}} />
      </div>
    </div>
  );
}

export default function PhoneStage({
  theme: th = 'studio', phone, face, layout = 'stage', zooms = [], zoomIn = 0.45, zoomOut = 0.6, phoneHeight = 0.88, animateIn = false,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const D = useDur();
  const {width: W, height: H} = useVideoConfig();
  const split = layout === 'split';

  // Device size: 9 : 19.5 screen plus rim.
  const ph = H * Math.max(0.5, Math.min(0.95, phoneHeight));
  const pw = ph * 0.47;

  // Zoom envelope: strongest active zoom wins. Ease in-out both ways, no overshoot.
  let z = 0;
  let focusY = 0.5;
  let scale = 1;
  for (const zm of zooms) {
    const inK = ramp(t, zm.at, zoomIn, easeInOut);
    const outK = ramp(t, Math.max(zm.at + zoomIn, Math.min(zm.at + zoomIn + (zm.dur ?? 2), D - zoomOut)), zoomOut, easeInOut);
    const k = Math.min(inK, 1 - outK);
    if (k > z) { z = k; focusY = zm.focusY ?? 0.5; scale = zm.scale ?? 1.7; }
  }
  const s = lerp(1, scale, z);
  const py = (Math.max(0, Math.min(1, focusY)) - 0.5) * ph;
  const ty = -py * s * z;

  const rise = animateIn ? ramp(t, 0, 0.7, easeOutExpo) : 1;

  // Regions.
  const m = Math.round(H * 0.035);
  const stageW = split ? W * 0.36 : W;
  const faceBox = split
    ? {left: stageW, top: m, width: W - stageW - m, height: H - m * 2}
    : {left: W - m - W * 0.17, top: H - m - W * 0.17 * 0.75, width: W * 0.17, height: W * 0.17 * 0.75};

  const devShadow = theme.shadow === 'none' ? '0 0 0 1px rgba(255,255,255,.06)' : '0 40px 90px rgba(0,0,0,.55), 0 0 0 1px rgba(0,0,0,.4)';

  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <RibbonWallpaper theme={theme} t={t} dim={split ? 0.35 : 0} />
      <div style={{position: 'absolute', left: 0, top: 0, width: stageW, height: H, overflow: 'hidden'}}>
        <div style={{
          position: 'absolute', left: stageW / 2 - pw / 2, top: H / 2 - ph / 2,
          transform: `translateY(${ty + (1 - rise) * H * 0.6}px) scale(${s})`, transformOrigin: 'center center',
          opacity: lerp(0, 1, Math.min(1, rise * 1.5)),
        }}>
          <Device w={pw} h={ph} shadow={devShadow}>
            {phone ? <Media src={phone} /> : null}
          </Device>
        </div>
      </div>
      {face && (
        <div style={{
          position: 'absolute', ...faceBox, overflow: 'hidden', borderRadius: theme.radius.card, background: c.bg2,
          boxShadow: theme.shadow,
        }}>
          <Media src={face} />
          <div style={{position: 'absolute', inset: 0, borderRadius: theme.radius.card, border: `${theme.hairline * (split ? 1 : 2)}px solid ${c.line}`, pointerEvents: 'none'}} />
        </div>
      )}
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <PhoneStage
      theme={theme}
      phone={<PlaceholderPhone />}
      face={<PlaceholderFace />}
      zooms={[{at: 1.55, dur: 2.05, focusY: 0.8, scale: 1.85}]}
    />
  );
}
