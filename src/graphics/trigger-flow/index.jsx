import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, useTimeScale, ramp, springAt, easeOut, easeInOut, easeIn, clamp01, lerp} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';
import {Icon} from './icons.jsx';
import {measure, partialD, pointAt, arrowHead} from './geom.js';

export const meta = {
  slug: 'trigger-flow',
  name: 'Trigger Flow',
  category: 'Diagrams',
  kind: 'scene',
  purpose: 'An automation in three beats: trigger, action, result. Each icon node appears as it is named, the connector draws on, and a pulse runs along it so the next node lights up as it fires.',
  whenToUse: 'When you explain what an automation or agent does step by step: "an order comes in, the agent checks stock, the supplier gets an email". Time `gap` to the narration so each node fires as you say it.',
  avoid: 'More than 5 steps or branching logic (use decision-flowchart or flow-network). Step names longer than about three words.',
  durationInFrames: 150,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'steps', type: '{caption?: string, label: string, icon?: string}[]', default: '[]', description: 'Nodes left to right (2-5). caption: small word above (e.g. "Trigger"). icon: bolt, cart, mail, bot, check, sheet, chat, clock, webhook, package, dollar, user, doc, search, bell, truck, store, code, refresh, star, tag, chart.'},
    {name: 'title', type: 'string', default: "''", description: 'Optional heading, top-left.'},
    {name: 'gap', type: 'number', default: '1', description: 'Seconds between nodes firing. Match to speech.'},
    {name: 'carry', type: 'string', default: "''", description: 'Icon name that rides the pulse (e.g. "package", "mail"). Empty sends a glowing dot.'},
    {name: 'highlight', type: 'number | null', default: 'null', description: 'Index of a node to circle with a drawn ellipse once the flow has run (the step that matters).'},
    {name: 'drawIcons', type: 'boolean', default: 'true', description: 'Icons stroke themselves on as each node appears (the hand-drawn feel). False shows them whole.'},
  ],
  sources: [
    {creator: 'Ali Abdaal', videoId: 'vghv2DLGvVg', t: '8:22', seconds: 502, note: 'You post / They comment / Automation fires: small captioned pill nodes join left to right with dotted connectors, each node popping in with a short right slide as it is named.'},
    {creator: 'Alex Hormozi', videoId: 'pwZJcLZc3_Y', t: '3:30', seconds: 210, note: 'Drawn icon chain: each icon strokes itself in, arrows draw after the nodes, a package rides the curved arrow, and a hand-drawn ellipse circles the key node last.'},
  ],
};

// A hand-drawn ellipse that overshoots its start a little, like a marker loop.
function ellipseD(cx, cy, rx, ry) {
  const pts = [];
  const a0 = -2.2, sweep = Math.PI * 2 + 0.55;
  for (let i = 0; i <= 64; i++) {
    const a = a0 + (sweep * i) / 64;
    const k = 1 + 0.045 * Math.sin(a * 3 + 0.7) + (i / 64) * 0.05;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  return pts;
}

export default function TriggerFlow({
  theme: th = 'studio', steps = [], title = '', gap = 1, carry = '', highlight = null, drawIcons = true,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const s = useTimeScale(5);
  const glowy = theme.glow(c.accent) !== 'none';
  const lifted = theme.shadow !== 'none';
  const list = steps.slice(0, 5);
  const n = Math.max(1, list.length);

  // Layout: one row, centred; the lower-right corner stays clear.
  const T = n <= 3 ? 232 : n === 4 ? 196 : 164;
  const span = Math.min(1440, (n - 1) * 640);
  const cx0 = 960 - span / 2;
  const step = n > 1 ? span / (n - 1) : 0;
  const cy = title ? 540 : 500;
  const nodeX = (i) => cx0 + i * step;
  const labelW = Math.max(240, Math.min(560, step - 50 || 560));

  // Timeline (design seconds, compressed for short Sequences).
  const bgIn = ramp(t, 0, s(0.35));
  const titleIn = ramp(t, s(0.05), s(0.45));
  const g = s(gap);
  const fireAt = (i) => s(0.6) + i * g;
  const appearAt = (i) => (i === 0 ? s(0.15) : fireAt(i - 1) + s(0.18));
  const lastFire = fireAt(n - 1);
  const exit = ramp(t, dur - 0.5, 0.45, easeIn);

  // Connector geometry (tile edge to tile edge).
  const conns = list.slice(0, -1).map((_, i) => {
    const a = [nodeX(i) + T / 2 + 22, cy], b = [nodeX(i + 1) - T / 2 - 22, cy];
    return measure([a, [(a[0] + b[0]) / 2, cy], b]);
  });

  const accentFx = glowy ? `drop-shadow(0 0 8px ${c.accent})` : lifted ? 'drop-shadow(0 2px 5px rgba(0,0,0,.4))' : 'none';

  return (
    <AbsoluteFill style={{opacity: bgIn * (1 - exit), transform: `scale(${1 - exit * 0.03})`}}>
      <SceneBackground theme={theme} />

      {title && (
        <div style={font(theme, 'display', {position: 'absolute', left: 160, top: 116, fontSize: 64, lineHeight: 1.05, color: c.text, maxWidth: 1200,
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', opacity: titleIn, transform: `translateY(${(1 - titleIn) * 16}px)`})}>{title}</div>
      )}

      {/* Connectors: dotted rail draws on, the lit trail follows the pulse. */}
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        {conns.map((m, i) => {
          const draw = ramp(t, fireAt(i) + s(0.02), s(0.38), easeInOut);
          const travel = ramp(t, fireAt(i) + s(0.28), Math.max(0.1, g - s(0.28)), easeInOut);
          const end = pointAt(m, 1);
          const headIn = ramp(t, fireAt(i) + s(0.3), s(0.15));
          return (
            <g key={i}>
              <path d={partialD(m, draw)} fill="none" stroke={c.textDim} strokeWidth={6} strokeLinecap="round" strokeDasharray="0.1 16" />
              {travel > 0 && <path d={partialD(m, travel)} fill="none" stroke={c.accent} strokeWidth={5} strokeLinecap="round" style={{filter: accentFx}} />}
              <path d={arrowHead(end.x, end.y, 0, 15, 0.62)} fill="none" stroke={travel >= 1 ? c.accent : c.textDim} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" opacity={headIn} />
            </g>
          );
        })}
      </svg>

      {/* Pulses (dot or a carried icon) */}
      {conns.map((m, i) => {
        const start = fireAt(i) + s(0.28);
        const travel = ramp(t, start, Math.max(0.1, g - s(0.28)), easeInOut);
        if (t < start || travel >= 1) return null;
        const p = pointAt(m, travel);
        const fade = Math.min(ramp(t, start, s(0.1)), 1 - ramp(travel, 0.9, 0.1));
        if (carry) {
          return (
            <div key={i} style={{position: 'absolute', left: p.x, top: p.y - 46, transform: 'translate(-50%,-50%)', opacity: fade,
              width: 64, height: 64, borderRadius: theme.radius.small, background: c.surface2, border: `${theme.hairline}px solid ${c.accent}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: glowy ? `0 0 18px ${c.accent}` : 'none'}}>
              <Icon name={carry} size={38} color={c.accent} stroke={3.2} />
            </div>
          );
        }
        return (
          <div key={i} style={{position: 'absolute', left: p.x, top: p.y, width: 22, height: 22, transform: 'translate(-50%,-50%)', opacity: fade,
            borderRadius: '50%', background: c.accent, boxShadow: glowy ? `0 0 10px ${c.accent}, 0 0 26px ${c.accent}` : `0 0 0 7px ${c.bg}`}} />
        );
      })}

      {/* Nodes */}
      {list.map((st, i) => {
        const x = nodeX(i);
        const at = appearAt(i);
        const inP = ramp(t, at, s(0.4), easeOut);
        if (inP <= 0) return null;
        const pop = springAt(t, fireAt(i), {damping: 10, stiffness: 190, fps});
        const fire = ramp(t, fireAt(i), s(0.25));
        const isLast = i === n - 1;
        const scale = (0.86 + 0.14 * inP) * (1 + (pop > 1 ? (pop - 1) * 0.45 : 0));
        const ring = ramp(t, fireAt(i), s(0.7), easeOut);
        const fill = isLast ? fire : 0;
        const iconCol = fill > 0.5 ? c.onAccent : fire > 0.5 ? c.accent : c.textMuted;
        const draw = drawIcons ? ramp(t, at + s(0.05), s(0.65), easeInOut) : 1;
        const lab = st.label || '';
        const labFs = Math.max(28, Math.min(46, (labelW / Math.max(1, lab.length)) * 1.75));
        return (
          <div key={i} style={{position: 'absolute', left: x, top: cy, opacity: inP, transform: `translate(calc(-50% + ${(1 - inP) * -26}px), -50%)`}}>
            {st.caption && (
              <div style={font(theme, 'label', {position: 'absolute', left: '50%', bottom: T + 26, transform: 'translateX(-50%)', fontSize: 26,
                color: fire > 0.5 ? c.text : c.textMuted, whiteSpace: 'nowrap'})}>{st.caption}</div>
            )}
            <div style={{position: 'relative', width: T, height: T, transform: `scale(${scale})`}}>
              {/* ripple */}
              {ring > 0 && ring < 1 && (
                <div style={{position: 'absolute', inset: 0, borderRadius: theme.radius.card, border: `3px solid ${c.accent}`,
                  transform: `scale(${1 + ring * 0.38})`, opacity: (1 - ring) * 0.8}} />
              )}
              <div style={{position: 'absolute', inset: 0, borderRadius: theme.radius.card, background: c.surface,
                border: `${theme.hairline}px solid ${c.line}`, boxShadow: theme.shadow}} />
              <div style={{position: 'absolute', inset: 0, borderRadius: theme.radius.card, border: `3px solid ${isLast ? c.accent : c.accent2}`, opacity: fire * (1 - fill),
                boxShadow: glowy && fire > 0 ? `0 0 26px ${isLast ? c.accent : c.accent2}` : 'none'}} />
              <div style={{position: 'absolute', inset: 0, borderRadius: theme.radius.card, background: c.accent, opacity: fill,
                boxShadow: glowy ? `0 0 40px ${c.accent}` : 'none'}} />
              <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                <Icon name={st.icon || 'bolt'} size={T * 0.44} color={iconCol} draw={draw} stroke={3} />
              </div>
            </div>
            <div style={font(theme, 'body', {position: 'absolute', left: '50%', top: T + 30, transform: 'translateX(-50%)', width: labelW, textAlign: 'center',
              fontSize: labFs, fontWeight: 700, lineHeight: 1.15, color: fire > 0.5 || i === 0 ? c.text : c.textMuted,
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'})}>{lab}</div>
          </div>
        );
      })}

      {/* Drawn ellipse around the key node */}
      {highlight != null && highlight >= 0 && highlight < n && (() => {
        const m = measure(ellipseD(nodeX(highlight), cy + 34, Math.max(T * 0.82, labelW * 0.6), T * 0.98));
        const k = ramp(t, lastFire + s(0.55), s(0.65), easeInOut);
        if (k <= 0) return null;
        return (
          <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
            <path d={partialD(m, k)} fill="none" stroke={c.accent} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" style={{filter: accentFx}} />
          </svg>
        );
      })()}
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <TriggerFlow
      theme={theme}
      title="Restock automation"
      steps={[
        {caption: 'Trigger', label: 'New order', icon: 'cart'},
        {caption: 'Action', label: 'Agent checks stock', icon: 'bot'},
        {caption: 'Result', label: 'Supplier emailed', icon: 'mail'},
      ]}
      highlight={1}
    />
  );
}
