import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, useTimeScale, ramp, springAt, easeOut, easeInOut, easeIn, clamp01} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';

export const meta = {
  slug: 'axis-matrix',
  name: 'Axis Matrix',
  category: 'Data',
  kind: 'scene',
  purpose: 'A 2x2 matrix that builds in front of the viewer: the axes draw, the ends get named, then each option drops into its quadrant as it is mentioned. One option lights up at the end as the pick.',
  whenToUse: 'When you sort options on two dimensions: effort vs payoff, cost vs quality, "easy wins vs big bets". Bring it back each time you add an option (raise count, set startWith to what is already on the board) so the chart grows with the list.',
  avoid: 'More than 6 items, or axes that need real numbers (this places items by judgement, not data). Item labels longer than about 3 words.',
  durationInFrames: 210,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'title', type: 'string', default: "''", description: 'Heading top-left; an accent underline draws under it.'},
    {name: 'xAxis', type: '{lo: string, hi: string}', default: "{lo: 'Low', hi: 'High'}", description: 'Names for the left and right ends of the horizontal axis.'},
    {name: 'yAxis', type: '{lo: string, hi: string}', default: "{lo: 'Low', hi: 'High'}", description: 'Names for the bottom and top ends of the vertical axis.'},
    {name: 'quadrants', type: '[string, string, string, string]', default: '[]', description: 'Optional quadrant names in order top-left, top-right, bottom-left, bottom-right.'},
    {name: 'items', type: '{label: string, x: number, y: number}[]', default: '[]', description: 'Options to place. x and y run 0..1 (x: left to right, y: bottom to top). Numbered in order.'},
    {name: 'count', type: 'number', default: 'items.length', description: 'How many items to show this time.'},
    {name: 'startWith', type: 'number', default: '0', description: 'Items already on the board when it opens (no write-on). Use when the chart returns with one more item.'},
    {name: 'highlightIndex', type: 'number | null', default: 'null', description: 'Item that lights up as the pick after the last one lands; its quadrant gets an accent wash and the rest dim.'},
    {name: 'itemGap', type: 'number', default: '0.75', description: 'Seconds between item drops. Match it to the speech.'},
  ],
  sources: [{creator: 'Alex Hormozi', videoId: 'pwZJcLZc3_Y', t: '1:12', seconds: 72, note: 'Hand-lettered axis chart (difficulty vs money) returns full-screen with one more circled, numbered item each time; labels write on left to right. Also 3:12, 4:50, 7:22, 11:30, 17:06.'}],
};

// Plot area (1920x1080). Ends at x 1330 so the lower-right corner stays clear for a face cam.
const P = {x: 360, y: 252, w: 1000, h: 628};
const CX = P.x + P.w / 2;
const CY = P.y + P.h / 2;
const GAP = 12;

export default function AxisMatrix({
  theme: th = 'studio', title = '', xAxis = {lo: 'Low', hi: 'High'}, yAxis = {lo: 'Low', hi: 'High'},
  quadrants = [], items = [], count, startWith = 0, highlightIndex = null, itemGap = 0.75,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const s = useTimeScale(7);
  const glowy = theme.glow(c.accent) !== 'none';
  const round = theme.radius.pill > 10;
  const n = Math.max(0, Math.min(items.length, count ?? items.length));
  const pre = Math.max(0, Math.min(n, startWith));

  // Timeline (design seconds, compressed in short Sequences).
  const bgIn = ramp(t, 0, s(0.35));
  const titleIn = ramp(t, s(0.1), s(0.45));
  const underline = ramp(t, s(0.4), s(0.5), easeInOut);
  const axes = ramp(t, s(0.35), s(0.75), easeInOut);
  const endsIn = ramp(t, s(0.9), s(0.4));
  const namesIn = ramp(t, s(1.0), s(0.4));
  const itemsAt = s(1.4);
  const gap = s(itemGap);
  const lastAt = itemsAt + Math.max(0, n - pre - 1) * gap;
  const hlAt = lastAt + s(0.85);
  const hasHl = highlightIndex != null && highlightIndex >= 0 && highlightIndex < n;
  const hl = hasHl ? ramp(t, hlAt, s(0.45), easeInOut) : 0;
  const exit = ramp(t, dur - 0.5, 0.45, easeIn);

  // Which quadrant the highlighted item sits in (0 TL, 1 TR, 2 BL, 3 BR).
  const quadOf = (it) => (it.y >= 0.5 ? 0 : 2) + (it.x >= 0.5 ? 1 : 0);
  const hlQuad = hasHl ? quadOf(items[highlightIndex]) : -1;

  const quadRects = [
    {x: P.x, y: P.y, w: P.w / 2 - GAP, h: P.h / 2 - GAP},
    {x: CX + GAP, y: P.y, w: P.w / 2 - GAP, h: P.h / 2 - GAP},
    {x: P.x, y: CY + GAP, w: P.w / 2 - GAP, h: P.h / 2 - GAP},
    {x: CX + GAP, y: CY + GAP, w: P.w / 2 - GAP, h: P.h / 2 - GAP},
  ];

  const titleFs = Math.max(40, Math.min(66, 1500 / Math.max(1, title.length * 0.56)));
  const axisFx = glowy ? `drop-shadow(0 0 8px ${c.accent2})` : 'none';
  const halfW = (P.w / 2 + 34) * axes;
  const halfH = (P.h / 2 + 34) * axes;
  const head = 16;

  const endLabel = (text, style) => (
    <div style={font(theme, 'label', {
      position: 'absolute', fontSize: 26, color: c.textMuted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
      opacity: endsIn, ...style,
    })}>{text}</div>
  );

  return (
    <AbsoluteFill style={{opacity: bgIn * (1 - exit), filter: exit > 0 ? `blur(${exit * 8}px)` : 'none'}}>
      <SceneBackground theme={theme} />

      {title && (
        <div style={{position: 'absolute', left: 160, top: 70, maxWidth: 1560, opacity: titleIn, transform: `translateY(${(1 - titleIn) * 16}px)`}}>
          <div style={{position: 'relative', display: 'inline-block', paddingBottom: 16}}>
            <div style={font(theme, 'display', {fontSize: titleFs, lineHeight: 1.05, color: c.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 1560})}>{title}</div>
            <div style={{position: 'absolute', left: 0, bottom: 0, height: 7, width: `${underline * 100}%`, background: c.accent, borderRadius: theme.radius.pill > 10 ? 4 : 0, boxShadow: glowy ? `0 0 14px ${c.accent}` : 'none'}} />
          </div>
        </div>
      )}

      {/* Quadrant panels */}
      {quadRects.map((r, i) => {
        const k = ramp(t, s(0.55 + i * 0.08), s(0.45));
        const wash = i === hlQuad ? hl : 0;
        return (
          <div key={i} style={{
            position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h, opacity: k * (1 - hl * (i === hlQuad ? 0 : 0.35)),
            transform: `scale(${0.96 + 0.04 * k})`, borderRadius: theme.radius.small, overflow: 'hidden',
            background: c.surface, border: `${theme.hairline}px solid ${wash > 0.5 ? c.accent : c.line}`,
          }}>
            <div style={{position: 'absolute', inset: 0, background: c.accent, opacity: wash * 0.1}} />
            {quadrants[i] && (
              <div style={font(theme, 'label', {
                position: 'absolute', fontSize: 23, color: wash > 0.5 ? c.accent : c.textDim, opacity: namesIn,
                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: r.w - 44,
                ...(i % 2 === 0 ? {left: 22} : {right: 22, textAlign: 'right'}),
                ...(i < 2 ? {top: 20} : {bottom: 20}),
              })}>{quadrants[i]}</div>
            )}
          </div>
        );
      })}

      {/* Axes, drawn from the centre outward, arrowheads on the high ends */}
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, overflow: 'visible', filter: axisFx}}>
        <line x1={CX - halfW} y1={CY} x2={CX + halfW} y2={CY} stroke={c.text} strokeWidth={4} strokeLinecap="round" />
        <line x1={CX} y1={CY - halfH} x2={CX} y2={CY + halfH} stroke={c.text} strokeWidth={4} strokeLinecap="round" />
        {axes > 0.92 && (
          <g fill={c.text} opacity={ramp(t, s(1.0), s(0.2))}>
            <polygon points={`${CX + halfW + head},${CY} ${CX + halfW - 2},${CY - head * 0.7} ${CX + halfW - 2},${CY + head * 0.7}`} />
            <polygon points={`${CX},${CY - halfH - head} ${CX - head * 0.7},${CY - halfH + 2} ${CX + head * 0.7},${CY - halfH + 2}`} />
          </g>
        )}
      </svg>

      {/* Axis end names */}
      {endLabel(xAxis.lo, {right: 1920 - (P.x - 50), top: CY - 16, maxWidth: P.x - 70, textAlign: 'right', transform: `translateX(${(1 - endsIn) * 12}px)`})}
      {endLabel(xAxis.hi, {left: P.x + P.w + 70, top: CY - 16, maxWidth: 400, color: c.text, transform: `translateX(${(1 - endsIn) * -12}px)`})}
      {endLabel(yAxis.hi, {left: CX - 300, width: 600, textAlign: 'center', top: P.y - 92, color: c.text, transform: `translateY(${(1 - endsIn) * 10}px)`})}
      {endLabel(yAxis.lo, {left: CX - 300, width: 600, textAlign: 'center', top: P.y + P.h + 58, transform: `translateY(${(1 - endsIn) * -10}px)`})}

      {/* Items */}
      {items.slice(0, n).map((it, i) => {
        const at = i < pre ? s(0.9) : itemsAt + (i - pre) * gap;
        const drop = i < pre ? ramp(t, at, s(0.35)) : springAt(t, at, {damping: 12, stiffness: 210, fps});
        const write = i < pre ? ramp(t, at, s(0.35)) : ramp(t, at + s(0.12), s(0.55), easeOut);
        if (drop <= 0) return null;
        const px = P.x + clamp01(it.x) * P.w;
        const py = P.y + (1 - clamp01(it.y)) * P.h;
        const isHl = hasHl && i === highlightIndex;
        const on = isHl ? hl : 0;
        const dim = hasHl && !isHl ? hl * 0.55 : 0;
        const pulse = isHl ? springAt(t, hlAt, {damping: 9, stiffness: 220, fps}) : 0;
        const pop = isHl && pulse > 1 ? (pulse - 1) * 0.5 : 0;
        const ring = isHl ? ramp(t, hlAt, s(0.8)) : 0;
        // Label stays inside the item's own quadrant: right of the marker unless
        // there is more room on the left.
        const lo = it.x >= 0.5 ? CX + GAP : P.x;
        const hi = it.x >= 0.5 ? P.x + P.w : CX - GAP;
        const roomR = hi - px - 44;
        const roomL = px - lo - 44;
        const leftSide = roomR < 220 && roomL > roomR;
        const labelW = Math.max(120, Math.min(330, leftSide ? roomL : roomR));
        const size = 56;
        return (
          <div key={i} style={{position: 'absolute', left: px, top: py, opacity: 1 - dim}}>
            {isHl && ring > 0 && ring < 1 && (
              <div style={{
                position: 'absolute', left: 0, top: 0, width: size, height: size, transform: `translate(-50%,-50%) scale(${1 + ring * 1.6})`,
                borderRadius: round ? '50%' : 2, border: `3px solid ${c.accent}`, opacity: 1 - ring,
              }} />
            )}
            <div style={{
              position: 'absolute', left: 0, top: 0, width: size, height: size,
              transform: `translate(-50%,-50%) translateY(${(1 - Math.min(1, drop)) * -34}px) scale(${Math.max(0, drop) * (1 + pop)})`,
              borderRadius: round ? '50%' : 2, border: `3px solid ${on > 0.5 ? c.accent : c.text}`,
              background: on > 0.5 ? c.accent : c.bg, display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: on > 0.5 && glowy ? `0 0 24px ${c.accent}` : 'none',
            }}>
              <div style={font(theme, 'label', {fontSize: 26, letterSpacing: 0, textTransform: 'none', color: on > 0.5 ? c.onAccent : c.text, lineHeight: 1})}>{i + 1}</div>
            </div>
            <div style={{
              position: 'absolute', top: 0, transform: 'translateY(-50%)', width: labelW,
              ...(leftSide ? {right: size / 2 + 16, textAlign: 'right'} : {left: size / 2 + 16}),
              clipPath: `inset(-20% ${(1 - write) * 100}% -20% 0)`,
            }}>
              <div style={font(theme, 'body', {
                fontSize: 34, fontWeight: 700, lineHeight: 1.12, color: on > 0.5 ? c.accent : c.text,
                textShadow: on > 0.5 && glowy ? `0 0 14px ${c.accent}` : 'none',
                display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
              })}>{it.label}</div>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <AxisMatrix
      theme={theme}
      title="Where to automate first"
      xAxis={{lo: 'Low payoff', hi: 'High payoff'}}
      yAxis={{lo: 'Hard to build', hi: 'Easy to build'}}
      quadrants={['Nice to have', 'Do first', 'Skip', 'Big bets']}
      items={[
        {label: 'Inbox triage', x: 0.12, y: 0.8},
        {label: 'Client onboarding emails', x: 0.6, y: 0.78},
        {label: 'Lead research', x: 0.62, y: 0.3},
        {label: 'Social scheduling', x: 0.1, y: 0.26},
        {label: 'Custom CRM agent', x: 0.64, y: 0.17},
      ]}
      highlightIndex={1}
    />
  );
}
