import React, {useId} from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, clamp01} from '../../core/motion.js';
import {resolveTheme} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderScreen, PlaceholderPhone} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'push-slide',
  name: 'Push Slide',
  category: 'Transitions',
  kind: 'wrapper',
  purpose: 'The two shots sit side by side and push across the frame together, with motion blur and a thin seam between them, so the viewer feels they moved to a neighbouring view, not a new place.',
  whenToUse: 'Switching between two views of the same task: desktop to phone, editor to preview, before to after. Reach for it when you say "now on the phone", "over here" or "and the result".',
  avoid: 'Unrelated shots (use blur-rack or a cut) or more than one push in a row; it reads as a carousel.',
  durationInFrames: 90,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin. The seam between the panels uses the skin ground colour.'},
    {name: 'from', type: 'ReactNode | src', default: 'none', description: 'Outgoing shot, shown before the push.'},
    {name: 'to', type: 'ReactNode | src', default: 'none', description: 'Incoming shot, shown after the push.'},
    {name: 'at', type: 'number | null', default: 'null (centred)', description: 'Seconds when the push starts. Null centres it in the Sequence.'},
    {name: 'duration', type: 'number', default: '0.55', description: 'Seconds the push takes.'},
    {name: 'direction', type: "'left' | 'right' | 'up' | 'down'", default: "'left'", description: 'Way the content travels. left = incoming enters from the right.'},
    {name: 'gap', type: 'number', default: '16', description: 'Seam between the two panels in px (1080p).'},
    {name: 'motionBlur', type: 'number', default: '1', description: 'Directional blur strength, scaled by velocity. 0 turns it off.'},
  ],
  sources: [
    {creator: 'Riley Brown', videoId: 'd9DXwtHdqgw', t: '3:05', seconds: 185, note: 'Desktop capture and phone-on-wallpaper scene push sideways together, ~0.5 s, eased, both directions.'},
    {creator: 'Riley Brown', videoId: 'zU0jqYKTgMs', t: '1:23', seconds: 83, note: 'Dark desktop pane pushes over the phone view; thin dark seam visible mid-move, slight blur.'},
  ],
};

// Quartic ease-in-out: slow start, fast middle, soft landing (a "whip" push).
const easeInOutQuart = (x) => {
  const u = clamp01(x);
  return u < 0.5 ? 8 * u * u * u * u : 1 - Math.pow(-2 * u + 2, 4) / 2;
};

// Directional Gaussian blur via an SVG filter (CSS blur() is isotropic only).
function DirBlur({x = 0, y = 0, children}) {
  const id = `pushblur${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const on = x > 0.4 || y > 0.4;
  return (
    <>
      {on && (
        <svg width="0" height="0" style={{position: 'absolute'}}>
          <filter id={id} x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
            <feGaussianBlur stdDeviation={`${x.toFixed(2)} ${y.toFixed(2)}`} />
          </filter>
        </svg>
      )}
      <AbsoluteFill style={{filter: on ? `url(#${id})` : 'none'}}>{children}</AbsoluteFill>
    </>
  );
}

export default function PushSlide({theme: th = 'studio', from, to, at = null, duration = 0.55, direction = 'left', gap = 16, motionBlur = 1}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const {width: W, height: H} = useVideoConfig();

  const d = Math.max(0.1, Math.min(duration, dur * 0.8));
  const a = at == null ? (dur - d) / 2 : Math.max(0, Math.min(at, dur - d));

  const horiz = direction === 'left' || direction === 'right';
  const sign = direction === 'left' || direction === 'up' ? -1 : 1;
  const travel = (horiz ? W : H) + gap;
  const pos = (s) => sign * travel * easeInOutQuart((s - a) / d);

  const p = pos(t);
  const v = (pos(t + 1 / 120) - pos(t - 1 / 120)) * 60; // px per second
  const blur = Math.min(72, Math.abs(v) * 0.0045 * motionBlur);
  const moving = Math.abs(p) > 0.01 && Math.abs(p) < travel - 0.01;
  const done = Math.abs(p) >= travel - 0.01;

  const tr = (o) => (horiz ? `translate3d(${o}px,0,0)` : `translate3d(0,${o}px,0)`);

  return (
    <AbsoluteFill style={{backgroundColor: c.bg, overflow: 'hidden'}}>
      <DirBlur x={horiz ? blur : 0} y={horiz ? 0 : blur}>
        {!done && (
          <AbsoluteFill style={{transform: tr(p), overflow: 'hidden'}}>
            {from ? <Media src={from} /> : <AbsoluteFill style={{background: c.bg2}} />}
          </AbsoluteFill>
        )}
        {(moving || done) && (
          <AbsoluteFill style={{transform: tr(p - sign * travel), overflow: 'hidden'}}>
            {to ? <Media src={to} /> : <AbsoluteFill style={{background: c.bg2}} />}
          </AbsoluteFill>
        )}
      </DirBlur>
      {/* The seam rides between the panels with less blur than the footage, so
          it still reads as a crisp edge at full speed. */}
      {moving && gap > 0 && (
        <DirBlur x={horiz ? blur * 0.18 : 0} y={horiz ? 0 : blur * 0.18}>
          <div style={{
            position: 'absolute', background: c.bg,
            ...(horiz
              ? {top: 0, bottom: 0, width: gap, left: sign < 0 ? W + p : p - gap}
              : {left: 0, right: 0, height: gap, top: sign < 0 ? H + p : p - gap}),
          }} />
        </DirBlur>
      )}
    </AbsoluteFill>
  );
}

// Example footage: a phone screen on a soft gradient wallpaper (stand-in for a
// phone screencast scene).
function PhoneOnWallpaper() {
  return (
    <AbsoluteFill style={{background: 'linear-gradient(125deg,#c9d3d6 0%,#3a8f92 28%,#1c2a2e 46%,#b9c4c7 62%,#2f7f83 80%,#d9e0e2 100%)'}}>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 60% 80% at 20% 90%, rgba(230,90,80,.25), transparent 60%)'}} />
      <div style={{position: 'absolute', left: '50%', top: '50%', width: 430, height: 900, transform: 'translate(-50%,-50%)', borderRadius: 64, background: '#0b0b0d', padding: 14, boxShadow: '0 30px 80px rgba(0,0,0,.4)'}}>
        <div style={{position: 'relative', width: '100%', height: '100%', borderRadius: 52, overflow: 'hidden'}}>
          <PlaceholderPhone mode="dark" />
          <div style={{position: 'absolute', top: 16, left: '50%', width: 120, height: 34, borderRadius: 17, transform: 'translateX(-50%)', background: '#000'}} />
        </div>
      </div>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return <PushSlide theme={theme} from={<PlaceholderScreen variant="app" mode="dark" />} to={<PhoneOnWallpaper />} direction="left" />;
}
