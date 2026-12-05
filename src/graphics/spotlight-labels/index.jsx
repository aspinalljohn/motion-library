import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, ramp, easeOut, easeInOut, easeIn, useTimeScale} from '../../core/motion.js';
import {resolveTheme, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'spotlight-labels',
  name: 'Spotlight Labels',
  category: 'Text & captions',
  kind: 'wrapper',
  purpose: 'Pulls attention off busy footage onto the 1 to 3 names that matter. The footage blurs and darkens, big labels hold in the middle, then the labels fade and the footage racks back to sharp.',
  whenToUse: 'When you name the key things on screen in one breath ("chats, bots and code", "these three tools"), or sum up a busy screen in a word or two before diving in.',
  avoid: 'Labels longer than 1 to 3 words, more than 3 labels, or footage the viewer must keep reading while you talk.',
  durationInFrames: 120,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'labels', type: 'string[]', default: '[]', description: '1 to 3 short labels.'},
    {name: 'layout', type: "'row' | 'column'", default: "'row'", description: 'Labels side by side on one centred row, or stacked in a centred column.'},
    {name: 'accentIndex', type: 'number | null', default: 'null', description: 'Optional label to colour with the accent.'},
    {name: 'children', type: 'ReactNode | src', default: 'none', description: 'Footage to blur and dim behind the labels.'},
  ],
  sources: [{creator: 'Riley Brown', videoId: 'd9DXwtHdqgw', t: '1:34', seconds: 94, note: 'Whiteboard blurs and dims while three big names sit centred on one row; then the board racks back to sharp as the labels dissolve.'}],
};

export default function SpotlightLabels({theme: th = 'studio', labels = [], layout = 'row', accentIndex = null, children}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const s = useTimeScale(4);
  const items = labels.slice(0, 3);
  const n = Math.max(1, items.length);

  // Focus envelope: blur in, hold, rack back to sharp at the end.
  const focus = ramp(t, 0, s(0.4), easeInOut) * (1 - ramp(t, dur - s(0.55), s(0.5), easeInOut));
  const labelsOut = ramp(t, dur - s(0.7), s(0.35), easeIn);

  // Size: scale down for long labels so the row/column never overflows.
  const row = layout !== 'column';
  const gap = row ? 96 : 18;
  const chars = items.map((l) => Math.max(1, l.length));
  const fs = row
    ? Math.min(124, (1640 - gap * (n - 1)) / (chars.reduce((a, b) => a + b, 0) * 0.58))
    : Math.min(124, 1600 / (Math.max(...chars) * 0.58), 760 / (n * 1.2));

  const shadow = '0 6px 44px rgba(0,0,0,.55)';

  return (
    <AbsoluteFill style={{backgroundColor: c.bg, overflow: 'hidden'}}>
      <AbsoluteFill style={{filter: focus > 0.001 ? `blur(${focus * 16}px) brightness(${1 - focus * 0.55})` : 'none', transform: `scale(${1 + focus * 0.04})`}}>
        {children ? <Media src={children} /> : <AbsoluteFill style={{background: c.bg2}} />}
      </AbsoluteFill>
      <AbsoluteFill style={{
        alignItems: 'center', justifyContent: 'center', flexDirection: row ? 'row' : 'column', gap,
        padding: '0 140px',
      }}>
        {items.map((label, i) => {
          const k = ramp(t, s(0.22 + i * 0.08), s(0.4), easeOut);
          const vis = k * (1 - labelsOut);
          const blur = (1 - k) * 12 + labelsOut * 10;
          const isAcc = i === accentIndex;
          return (
            <div key={i} style={font(theme, 'display', {
              fontSize: fs, lineHeight: 1.08, whiteSpace: 'nowrap', maxWidth: 1640, overflow: 'hidden', textOverflow: 'ellipsis',
              color: isAcc ? c.accent : c.text,
              textShadow: isAcc && theme.glow(c.accent) !== 'none' ? theme.glow(c.accent) : shadow,
              opacity: vis, filter: blur > 0.05 ? `blur(${blur}px)` : 'none',
              transform: `scale(${0.95 + 0.05 * k})`,
            })}>{label}</div>
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <SpotlightLabels theme={theme} labels={['Chats', 'Bots', 'Code']} layout="row" accentIndex={null}>
      <PlaceholderScreen variant="dashboard" />
    </SpotlightLabels>
  );
}
