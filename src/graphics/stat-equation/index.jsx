import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOutExpo, easeIn, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';

export const meta = {
  slug: 'stat-equation',
  name: 'Stat Equation',
  category: 'Data',
  kind: 'scene',
  purpose: 'Builds a derived number in front of the viewer: stat x stat = result, one term per beat, each with a small coloured tag naming it. The result lands last in the accent colour, so the viewer sees where the number comes from.',
  whenToUse: 'When you explain how a number is made: "sessions times conversion times order value is your revenue", "spend divided by sales is your ACOS". Time each term to the moment you say it.',
  avoid: 'More than 4 terms, or values longer than ~7 characters (use a stat card instead). Equations the viewer must study; this is for one-glance arithmetic.',
  durationInFrames: 165,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'terms', type: '{value: string, label?: string}[]', default: '[]', description: 'Left-hand terms in order (2-4). Value is the big text, label the small tag under it.'},
    {name: 'operator', type: 'string | string[]', default: "'×'", description: 'Operator between terms, or one per gap (e.g. ["×", "÷"]).'},
    {name: 'result', type: '{value: string, label?: string}', default: '{}', description: 'The answer; lands last in the accent colour.'},
    {name: 'layout', type: "'auto' | 'row' | 'stack'", default: "'auto'", description: 'row: one line (a × b = c). stack: terms on top, a bigger result below. auto picks row when it fits large.'},
    {name: 'beat', type: 'number', default: '0.55', description: 'Seconds between terms.'},
    {name: 'tilt', type: 'boolean', default: 'true', description: 'Tags sit at a slight alternating angle (hand-placed sticker feel).'},
  ],
  sources: [
    {creator: 'PolyMatter', videoId: 't9PF8V132Y4', t: '1:50', seconds: 110, note: 'Annual Sales Growth 4% x Annual Revenue $713b: second term slides in with blur-to-sharp, operator pops, a gold "= $28b" rises in below.'},
    {creator: 'Fireship', videoId: '_uakNjlJ718', t: '0:54', seconds: 54, note: '47 x 59 = 2773 built term by term in big cream numerals; small tilted tags (MODULUS, PUBLIC) pop on and the result recolours on the beat.'},
  ],
};

// Rough advance widths (em) for fit-to-width without measuring the DOM.
const cw = (ch) => (/[0-9]/.test(ch) ? 0.62 : /[MW%]/.test(ch) ? 0.86 : /[A-Z$#&]/.test(ch) ? 0.68 : /[.,:;'!|]/.test(ch) ? 0.3 : ch === ' ' ? 0.28 : 0.56);
const em = (str) => [...String(str || '')].reduce((a, ch) => a + cw(ch), 0);

export default function StatEquation({
  theme: th = 'studio', terms = [], operator = '×', result = {}, layout = 'auto', beat = 0.55, tilt = true,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const s = useTimeScale(5.5);
  const glowy = theme.glow(c.accent) !== 'none';
  const lifted = theme.shadow !== 'none';
  const wide = theme.displayWidth || 1;
  const tints = c.tints && c.tints.length ? c.tints : [c.surface2];
  const ops = terms.map((_, i) => (i === 0 ? null : Array.isArray(operator) ? operator[i - 1] ?? operator[operator.length - 1] ?? '×' : operator));

  // Sizing: operators take ~1.1em each with their gaps.
  const OPW = 1.15;
  const maxW = 1600;
  const termsEm = terms.reduce((a, x) => a + em(x.value), 0) + (terms.length - 1) * OPW;
  const rowEm = termsEm + OPW + em(result.value);
  const rowFs = Math.min(190, maxW / (rowEm * wide));
  // Decide the layout on skin-neutral widths so every skin picks the same one.
  const mode = layout === 'auto' ? (maxW / rowEm >= 150 ? 'row' : 'stack') : layout;
  const topFs = mode === 'row' ? rowFs : Math.min(160, maxW / (termsEm * wide));
  const resFs = mode === 'row' ? rowFs : Math.min(topFs * 1.55, 250, (maxW * 0.8) / ((em(result.value) + OPW) * wide));

  // Timeline (design seconds). Each term lands on a beat; the result last.
  const b = Math.max(0.25, beat);
  const termAt = (i) => s(0.25 + i * b);
  const opAt = (i) => termAt(i) - s(b * 0.32);
  const eqAt = termAt(terms.length) - s(b * 0.2);
  const resAt = eqAt + s(0.22);
  const bgIn = ramp(t, 0, s(0.35));
  const exit = ramp(t, dur - 0.45, 0.42, easeIn);

  const valueStyle = (fs, color) => font(theme, 'display', {
    fontSize: fs, lineHeight: 1, color, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums',
    textShadow: color === c.accent && glowy ? theme.glow(c.accent) : lifted ? '0 10px 40px rgba(0,0,0,.35)' : 'none',
  });

  const tag = ({text, i, at, isResult}) => {
    if (!text) return null;
    const k = springAt(t, at, {damping: 12, stiffness: 210, fps});
    const rot = tilt ? (i % 2 ? 2.5 : -2.5) : 0;
    return (
      <div style={font(theme, 'label', {
        marginTop: 28, alignSelf: 'center', padding: '11px 20px 10px', fontSize: 29, lineHeight: 1, whiteSpace: 'nowrap',
        background: isResult ? c.accent : tints[i % tints.length], color: isResult ? c.onAccent : c.bg,
        borderRadius: theme.radius.small, transform: `rotate(${rot}deg) scale(${Math.max(0, k)})`,
        boxShadow: isResult && glowy ? `0 0 22px ${c.accent}` : 'none',
      })}>{text}</div>
    );
  };

  const term = ({x, i, fs}) => {
    const at = termAt(i);
    const k = ramp(t, at, s(0.45), easeOutExpo);
    return (
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: k, transform: `translateX(${(1 - k) * 70}px)`, filter: k < 1 ? `blur(${(1 - k) * 14}px)` : 'none'}}>
        <div style={valueStyle(fs, c.text)}>{x.value}</div>
        {tag({text: x.label, i, at: at + s(0.22)})}
      </div>
    );
  };

  const op = ({ch, at, fs, color = c.textMuted}) => {
    const k = springAt(t, at, {damping: 12, stiffness: 240, fps});
    return (
      <div style={font(theme, 'display', {
        fontSize: fs * 0.62, lineHeight: 1, color, width: fs * 0.95, textAlign: 'center', flex: 'none',
        transform: `scale(${Math.max(0, k)})`, opacity: Math.min(1, k * 2), fontStyle: 'normal',
        height: fs, display: 'flex', alignItems: 'center', justifyContent: 'center',
      })}>{ch}</div>
    );
  };

  const resK = ramp(t, resAt, s(0.55), easeOutExpo);
  const resPop = springAt(t, resAt, {damping: 13, stiffness: 170, fps});
  const flash = ramp(t, resAt + s(0.35), s(0.25)) * (1 - ramp(t, resAt + s(0.6), s(0.5)));
  const resultEl = ({fs}) => (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: resK,
      transform: `translateY(${(1 - resK) * 60}px) scale(${0.94 + 0.06 * resPop})`,
      filter: resK < 1 ? `blur(${(1 - resK) * 12}px)` : 'none',
    }}>
      <div style={{position: 'relative'}}>
        <div style={valueStyle(fs, c.accent)}>{result.value}</div>
        {/* A brief accent underline sweep once the result is set. */}
        <div style={{position: 'absolute', left: 0, bottom: -fs * 0.1, height: Math.max(4, fs * 0.04), width: `${ramp(t, resAt + s(0.3), s(0.45)) * 100}%`, background: c.accent, opacity: 0.4 + flash * 0.6, borderRadius: theme.radius.pill > 10 ? 99 : 0}} />
      </div>
      {tag({text: result.label, i: terms.length, at: resAt + s(0.35), isResult: true})}
    </div>
  );

  const termsRow = (fs) => terms.map((x, i) => (
    <React.Fragment key={i}>
      {i > 0 && op({ch: ops[i], at: opAt(i), fs})}
      {term({x, i, fs})}
    </React.Fragment>
  ));

  return (
    <AbsoluteFill style={{opacity: bgIn * (1 - exit), filter: exit > 0 ? `blur(${exit * 8}px)` : 'none'}}>
      <SceneBackground theme={theme} />
      {mode === 'row' ? (
        <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', paddingBottom: 60}}>
          <div style={{display: 'flex', alignItems: 'flex-start'}}>
            {termsRow(rowFs)}
            {op({ch: '=', at: eqAt, fs: rowFs})}
            {resultEl({fs: rowFs})}
          </div>
        </AbsoluteFill>
      ) : (
        <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', paddingBottom: 70, gap: 54}}>
          <div style={{display: 'flex', alignItems: 'flex-start'}}>{termsRow(topFs)}</div>
          <div style={{display: 'flex', alignItems: 'flex-start'}}>
            {op({ch: '=', at: eqAt, fs: resFs})}
            {resultEl({fs: resFs})}
            {/* Balance the equals sign so the result sits centred. */}
            <div style={{width: resFs * 0.95}} />
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <StatEquation
      theme={theme}
      terms={[
        {value: '48,000', label: 'Sessions'},
        {value: '3.2%', label: 'Conversion'},
        {value: '$42', label: 'Order value'},
      ]}
      result={{value: '$64.5K', label: 'Revenue'}}
    />
  );
}
