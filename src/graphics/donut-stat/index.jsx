import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOut, easeInOut, easeIn, lerp, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';

export const meta = {
  slug: 'donut-stat',
  name: 'Donut Stat',
  category: 'Data',
  kind: 'scene',
  purpose: 'A thick ring sweeps clockwise to a share while the number in its centre counts up to match. One proportion, said once, made visible.',
  whenToUse: 'When you say a share or a part of a whole: "72% of these tasks run without me now", "a third of revenue comes from one client". Works full-frame, over blurred footage, or beside the speaker with align left.',
  avoid: 'Several shares at once (one ring per beat). Values over 100%. Plain counts with no whole (use count-up-stat).',
  durationInFrames: 150,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'pct', type: 'number', default: '72', description: 'Share the ring fills to, 0 to 100.'},
    {name: 'value', type: 'string', default: "'' (counts the pct)", description: 'Big centre text. Leave empty to count up the percentage with the sweep; set it (e.g. "$100K+") to show a fixed figure instead.'},
    {name: 'label', type: 'string', default: "''", description: 'Small line above the number inside the ring (1 to 3 words).'},
    {name: 'caption', type: 'string', default: "''", description: 'Optional line under the ring (1 to 3 words).'},
    {name: 'align', type: "'center' | 'left'", default: "'center'", description: 'left puts the ring in the left third so a speaker can stay on the right.'},
    {name: 'children', type: 'ReactNode | src', default: 'none', description: 'Footage behind the ring, blurred and dimmed. Omit for the branded ground.'},
    {name: 'transparent', type: 'boolean', default: 'false', description: 'No ground at all, to lay the ring over footage on another track.'},
  ],
  sources: [{creator: 'PolyMatter', videoId: 't9PF8V132Y4', t: '9:58', seconds: 598, note: 'Thick grey ring on a blurred background; a blue arc sweeps clockwise to about 75% while an italic label and a large gold value fade up in the centre.'}],
};

export default function DonutStat({
  theme: th = 'studio', pct = 72, value = '', label = '', caption = '', align = 'center', children, transparent = false,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const s = useTimeScale(5);
  const glowy = theme.glow(c.accent) !== 'none';
  const lifted = theme.shadow !== 'none';
  const round = theme.radius.pill > 10;
  const share = Math.max(0, Math.min(100, pct));

  // Timeline.
  const focus = ramp(t, 0, s(0.5), easeInOut) * (1 - ramp(t, dur - 0.5, 0.5, easeInOut));
  const ringIn = springAt(t, s(0.1), {damping: 16, stiffness: 120, fps});
  const sweepAt = s(0.45), sweepLen = s(2.0);
  const sweep = ramp(t, sweepAt, sweepLen, easeOut);
  const labelIn = ramp(t, s(0.55), s(0.4));
  const valueIn = ramp(t, value ? s(0.9) : s(0.5), s(0.45));
  const land = ramp(t, sweepAt + sweepLen * 0.82, s(0.7));
  const capIn = ramp(t, sweepAt + sweepLen * 0.6, s(0.4));
  const exit = ramp(t, dur - 0.45, 0.4, easeIn);

  // Geometry.
  const D = 720, SW = 86, R = (D - SW) / 2, C = 2 * Math.PI * R;
  const cx = align === 'left' ? 600 : 960, cy = caption ? 505 : 540;
  const inner = D - SW * 2 - 40;
  const shown = value || `${Math.round(share * sweep)}%`;
  const longest = value || `${Math.round(share)}%`;
  const vfs = Math.min(200, inner / Math.max(2, longest.length * 0.6));
  const bump = Math.sin(Math.PI * land); // one soft swell when the sweep lands

  return (
    <AbsoluteFill>
      {!transparent && (
        children != null ? (
          <AbsoluteFill style={{backgroundColor: c.bg, overflow: 'hidden'}}>
            <AbsoluteFill style={{filter: `blur(${focus * 16}px) brightness(${1 - focus * 0.55})`, transform: `scale(${1 + focus * 0.05})`}}>
              <Media src={children} />
            </AbsoluteFill>
          </AbsoluteFill>
        ) : <SceneBackground theme={theme} />
      )}

      <AbsoluteFill style={{opacity: 1 - exit, filter: exit > 0 ? `blur(${exit * 10}px)` : 'none'}}>
        <div style={{
          position: 'absolute', left: cx - D / 2, top: cy - D / 2, width: D, height: D,
          transform: `scale(${(0.82 + 0.18 * ringIn) * (1 - exit * 0.04)})`, opacity: Math.min(1, ringIn * 1.6),
        }}>
          <svg width={D} height={D} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
            <circle cx={D / 2} cy={D / 2} r={R} fill="none" stroke={c.text} strokeOpacity={0.14} strokeWidth={SW} />
            {sweep > 0 && (
              <circle cx={D / 2} cy={D / 2} r={R} fill="none" stroke={c.accent} strokeWidth={SW + bump * 8}
                strokeDasharray={`${C * (share / 100) * sweep} ${C}`} strokeLinecap={round && share < 99.5 ? 'round' : 'butt'}
                transform={`rotate(-90 ${D / 2} ${D / 2})`}
                style={{filter: glowy ? `drop-shadow(0 0 14px ${c.accent})` : lifted ? 'drop-shadow(0 6px 14px rgba(0,0,0,.35))' : 'none'}} />
            )}
          </svg>
          <div style={{position: 'absolute', inset: SW + 10, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
            {label && (
              <div style={font(theme, 'body', {
                fontSize: 42, fontWeight: 600, color: c.textMuted, opacity: labelIn, transform: `translateY(${(1 - labelIn) * 10}px)`,
                whiteSpace: 'nowrap', maxWidth: inner, overflow: 'hidden', textOverflow: 'ellipsis', marginBottom: 2,
              })}>{label}</div>
            )}
            <div style={font(theme, 'display', {
              fontSize: vfs, lineHeight: 1.05, color: c.text, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap',
              opacity: valueIn, transform: `translateY(${(1 - valueIn) * 14}px) scale(${1 + bump * 0.03})`,
              textShadow: glowy ? theme.glow(c.accent) : lifted ? '0 8px 30px rgba(0,0,0,.4)' : 'none',
            })}>{shown}</div>
          </div>
        </div>
        {caption && (
          <div style={font(theme, 'label', {
            position: 'absolute', left: cx, top: cy + D / 2 + 30, transform: `translateX(-50%) translateY(${(1 - capIn) * 10}px)`,
            fontSize: 30, color: c.textMuted, opacity: capIn, whiteSpace: 'nowrap',
          })}>{caption}</div>
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <DonutStat theme={theme} pct={72} label="Tasks automated" caption="Every week" />
  );
}
