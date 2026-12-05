import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOutExpo, easeInOut} from '../../core/motion.js';
import {resolveTheme, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'count-up-stat',
  name: 'Count-Up Stat',
  category: 'Data',
  kind: 'wrapper',
  purpose: 'Turns one spoken number into the whole frame. The footage behind blurs and darkens while a huge number races up and locks.',
  whenToUse: 'The moment you say a number worth remembering: a cost, a result, a count. Best in a hook or as proof right after a claim.',
  avoid: 'Numbers you have no source for, or more than one stat at once. Use one per beat.',
  durationInFrames: 120,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'value', type: 'number', default: '5000', description: 'Number it lands on.'},
    {name: 'from', type: 'number', default: 'value * 0.2', description: 'Number it starts at.'},
    {name: 'prefix', type: 'string', default: "''", description: 'e.g. "$".'},
    {name: 'suffix', type: 'string', default: "''", description: 'e.g. "%", "x", "K".'},
    {name: 'decimals', type: 'number', default: '0', description: 'Decimal places.'},
    {name: 'label', type: 'string', default: "''", description: 'Small word under the number (1 to 3 words).'},
    {name: 'countDur', type: 'number', default: '1.2', description: 'Seconds the count takes.'},
    {name: 'children', type: 'ReactNode | src', default: 'none', description: 'Footage behind the number (blurred and dimmed). Omit for a plain branded ground.'},
  ],
  sources: [{creator: 'Riley Brown', videoId: 'XQfbNtp67OE', t: '0:21', seconds: 21, note: '"$5,000 worth of tokens": count-up over darkened, blurred B-roll.'}],
};

const fmt = (v, decimals) => v.toLocaleString('en-US', {minimumFractionDigits: decimals, maximumFractionDigits: decimals});

export default function CountUpStat({theme: th = 'studio', value = 5000, from, prefix = '', suffix = '', decimals = 0, label = '', countDur = 1.2, children}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const start = from ?? value * 0.2;

  const focus = ramp(t, 0, 0.45, easeInOut) * (1 - ramp(t, dur - 0.45, 0.45, easeInOut));
  const pop = springAt(t, 0.15, {damping: 15, stiffness: 160, fps});
  const k = easeOutExpo((t - 0.15) / countDur);
  const shown = t < 0.15 ? start : start + (value - start) * k;
  const labelIn = ramp(t, 0.15 + countDur * 0.75, 0.4);
  const out = ramp(t, dur - 0.4, 0.35, easeInOut);

  return (
    <AbsoluteFill style={{backgroundColor: c.bg, overflow: 'hidden'}}>
      <AbsoluteFill style={{filter: `blur(${focus * 18}px) brightness(${1 - focus * 0.62})`, transform: `scale(${1 + focus * 0.06})`}}>
        {children ? <Media src={children} /> : <AbsoluteFill style={{background: c.bg2}} />}
      </AbsoluteFill>
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', opacity: Math.min(1, pop * 1.4) * (1 - out), transform: `scale(${0.9 + 0.1 * pop + out * 0.04})`, filter: out > 0 ? `blur(${out * 10}px)` : 'none'}}>
        <div style={font(theme, 'display', {fontSize: 300, lineHeight: 1, color: c.text, fontVariantNumeric: 'tabular-nums', textShadow: theme.glow(c.accent) === 'none' ? '0 12px 60px rgba(0,0,0,.45)' : theme.glow(c.accent), whiteSpace: 'nowrap'})}>
          {prefix}{fmt(shown, decimals)}{suffix}
        </div>
        {label && (
          <div style={font(theme, 'label', {fontSize: 44, color: c.accent, marginTop: 34, opacity: labelIn, transform: `translateY(${(1 - labelIn) * 14}px)`})}>{label}</div>
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <CountUpStat theme={theme} value={5000} from={1100} prefix="$" label="in one run">
      <PlaceholderScreen variant="dashboard" />
    </CountUpStat>
  );
}
