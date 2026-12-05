import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, ramp, easeOutExpo, easeIn, lerp, prng, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderLogo} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'race-bars',
  name: 'Race Bars',
  category: 'Data',
  kind: 'scene',
  purpose: 'Frames a comparison as a race. Speed-streak bars whip in from the left with heavy motion blur and stop at different lengths, each tipped with a logo badge, so the leader is obvious at a glance.',
  whenToUse: 'Cold opens and topic intros that pit tools or approaches against each other ("which agent is winning", "X vs Y vs Z"), or when you rank 3 to 5 options by one measure.',
  avoid: 'Precise numbers the viewer must read (no axis, lengths are relative). More than 5 bars. Use count-up-stat for a single figure.',
  durationInFrames: 150,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'title', type: 'string', default: "''", description: 'Title above the bars (1 to 3 words).'},
    {name: 'bars', type: '{label, value, logo?}[]', default: '[]', description: '3 to 5 rows in display order. value sets the relative length; logo is a src string or node (defaults to a placeholder logo).'},
    {name: 'highlightIndex', type: 'number | null', default: '0', description: 'Bar drawn in the accent colour (usually the leader). null for none.'},
  ],
  sources: [{creator: 'Riley Brown', videoId: 'zU0jqYKTgMs', t: '0:02', seconds: 2, note: 'Agent race cold open: gradient speed-streak bars with app-icon tips whip in from the left edge over a starfield, staggered by row, then a slow push.'}],
};

const safeId = (s) => String(s).replace(/[^a-zA-Z0-9_-]/g, '');

function Stars({theme, t}) {
  const c = theme.colors;
  const r = prng(41);
  const stars = Array.from({length: 150}, () => ({x: r() * 1960, y: r() * 1080, s: 1 + r() * 1.8, a: 0.12 + r() * 0.5, d: 0.3 + r(), ph: r() * 6.28}));
  return (
    <AbsoluteFill>
      {stars.map((st, i) => (
        <div key={i} style={{
          position: 'absolute', left: ((st.x - t * 16 * st.d) % 1960 + 1960) % 1960 - 20, top: st.y, width: st.s, height: st.s,
          borderRadius: '50%', background: c.text, opacity: st.a * (0.75 + 0.25 * Math.sin(t * 2.2 + st.ph)),
        }} />
      ))}
    </AbsoluteFill>
  );
}

export default function RaceBars({theme: th = 'studio', title = '', bars = [], highlightIndex = 0}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const s = useTimeScale(5);
  const uid = safeId(React.useId());
  const rows = bars.slice(0, 5);
  const n = Math.max(1, rows.length);

  // Layout.
  const badge = n >= 5 ? 118 : n === 4 ? 140 : 156;
  const barH = Math.round(badge * 0.68);
  const pitch = badge + (n >= 5 ? 22 : 30);
  const blockH = n * pitch - (pitch - badge);
  const titleH = title ? 160 : 0;
  const top = (1080 - (titleH + blockH)) / 2 + titleH;
  const maxV = Math.max(1e-6, ...rows.map((b) => Math.max(0, b.value || 0)));
  const tipFor = (v) => lerp(640, 1420, Math.max(0, v || 0) / maxV);

  // Timeline.
  const bgIn = ramp(t, 0, s(0.3));
  const titleIn = ramp(t, s(0.15), s(0.55));
  const push = 1 + 0.035 * ramp(t, s(0.9), Math.max(0.1, dur - s(0.9)), (x) => x);
  const exit = ramp(t, dur - 0.45, 0.4, easeIn);
  const whip = s(0.8);

  const round = theme.radius.pill > 10;
  const titleFs = Math.max(44, Math.min(84, 1500 / Math.max(1, title.length * 0.56)));

  const row = (b, i) => {
    const start = s(0.3 + i * 0.09);
    const tip = tipFor(b.value);
    const from = -badge;
    const xAt = (tt) => lerp(from, tip, easeOutExpo((tt - start) / whip));
    const x = t < start ? from : xAt(t);
    const v = (x - (t - 1 / fps < start ? from : xAt(t - 1 / fps))) * fps;
    const sx = Math.min(64, Math.abs(v) / 80);
    const hi = i === highlightIndex;
    const color = hi ? c.accent : c.text;
    const barAlpha = hi ? 1 : 0.88 - 0.1 * Math.min(3, i);
    const y = top + i * pitch;
    const labelRight = Math.max(0, x - badge / 2 - 20);
    const labelMax = Math.max(0, (x - badge / 2) * 0.5);
    return (
      <div key={i} style={{position: 'absolute', left: 0, top: y, width: 1920, height: badge, filter: sx > 0.4 ? `url(#${uid}-${i})` : 'none', opacity: t < start ? 0 : 1}}>
        <svg width={0} height={0} style={{position: 'absolute'}}>
          <filter id={`${uid}-${i}`} x="-60%" y="-10%" width="220%" height="120%">
            <feGaussianBlur stdDeviation={`${sx.toFixed(2)} 0`} />
          </filter>
        </svg>
        {/* Streak: transparent at the frame edge, solid at the tip. */}
        <div style={{
          position: 'absolute', left: 0, top: (badge - barH) / 2, width: Math.max(0, x), height: barH,
          background: `linear-gradient(90deg, transparent 0%, ${color} 96%)`, opacity: barAlpha,
          borderRadius: `0 ${Math.min(barH / 2, theme.radius.pill)}px ${Math.min(barH / 2, theme.radius.pill)}px 0`,
        }}>
          <div style={{position: 'absolute', left: 0, right: 0, top: '14%', height: '16%', background: 'linear-gradient(90deg, transparent 30%, rgba(255,255,255,.28))'}} />
        </div>
        {b.label && labelMax > 60 && (
          <div style={font(theme, 'body', {
            position: 'absolute', right: 1920 - labelRight, top: badge / 2, transform: 'translateY(-50%)',
            maxWidth: labelMax, fontSize: Math.round(barH * 0.42), fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
            color: hi ? c.onAccent : c.bg, opacity: ramp(t, start + whip * 0.45, s(0.3)),
          })}>{b.label}</div>
        )}
        {/* Logo badge at the tip. */}
        <div style={{
          position: 'absolute', left: x - badge / 2, top: 0, width: badge, height: badge,
          borderRadius: round ? '50%' : theme.radius.pill, overflow: 'hidden', background: c.surface2,
          outline: hi ? `${Math.max(3, theme.hairline * 3)}px solid ${c.accent}` : 'none', outlineOffset: 4,
          boxShadow: hi && theme.glow(c.accent) !== 'none' ? `0 0 26px ${c.accent}` : 'none',
        }}>
          {b.logo ? <Media src={b.logo} fit="cover" /> : <PlaceholderLogo index={i} size={badge} radius={0} />}
        </div>
      </div>
    );
  };

  return (
    <AbsoluteFill style={{opacity: bgIn * (1 - exit), filter: exit > 0 ? `blur(${exit * 10}px)` : 'none'}}>
      <SceneBackground theme={theme} dim={0.25} />
      <Stars theme={theme} t={t} />
      <AbsoluteFill style={{transform: `scale(${push})`}}>
        {title && (
          <div style={font(theme, 'display', {
            position: 'absolute', left: 0, right: 0, top: top - titleH, textAlign: 'center', fontSize: titleFs, lineHeight: 1.1,
            color: c.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', padding: '0 200px',
            opacity: titleIn, filter: titleIn < 1 ? `blur(${(1 - titleIn) * 14}px)` : 'none', transform: `scale(${1.05 - 0.05 * titleIn})`,
          })}>{title}</div>
        )}
        {rows.map(row)}
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <RaceBars
      theme={theme}
      title="The agent race"
      bars={[
        {label: 'Relay', value: 96},
        {label: 'Prism', value: 78},
        {label: 'Orbit Autonomous Agents', value: 64},
        {label: 'Nova', value: 52},
      ]}
      highlightIndex={0}
    />
  );
}
