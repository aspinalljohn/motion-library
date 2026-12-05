import React, {useMemo, useId} from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOut, easeIn, easeInOut, clamp01, lerp, prng, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';

export const meta = {
  slug: 'route-progress',
  name: 'Route Progress',
  category: 'Diagrams',
  kind: 'scene',
  purpose: 'A journey drawn as a route on a map: the whole path appears as a beaded line, then a glowing line travels from a pulsing origin to where you are now, landing pins on each milestone it passes. Done vs still to go, at a glance.',
  whenToUse: 'When you describe a path with stages: a customer journey, a project timeline, a pipeline, "we are here". Use progress below 1 to show how far along you are, or 1 for a finished A-to-B story.',
  avoid: 'Precise geography or real maps (this is a stylised route), more than 5 milestones, or long labels.',
  durationInFrames: 210,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'points', type: '[x, y][]', default: 'winding left-to-right path', description: 'Route waypoints in frame fractions (0..1). A smooth curve passes through them. Keep the lower-right corner clear.'},
    {name: 'progress', type: 'number', default: '1', description: 'How far along the route the glowing line travels (0..1). The rest stays as a beaded line.'},
    {name: 'milestones', type: '{at: number, label: string}[]', default: '[]', description: 'Pins along the route; at = fraction of the route length (0..1).'},
    {name: 'originLabel', type: 'string', default: "''", description: 'Label at the start (pulsing ring).'},
    {name: 'destLabel', type: 'string', default: "''", description: 'Label at the destination.'},
    {name: 'hereLabel', type: 'string', default: "''", description: 'Tag under the line head once it stops short of the destination (e.g. "You are here").'},
    {name: 'title', type: 'string', default: "''", description: 'Optional heading, top-left.'},
    {name: 'drawDur', type: 'number', default: '2.6', description: 'Seconds the glowing line takes to travel to progress.'},
    {name: 'pulses', type: 'number', default: '2', description: 'How many times the origin ring pulses before the line starts.'},
  ],
  sources: [
    {creator: 'Johnny Harris', videoId: '20CgG5pUv9Q', t: '0:39', seconds: 39, note: 'Glowing route draws across a dark terrain from a pulsing origin ring; bright comet head, dimmer tail, camera drifts along.'},
    {creator: 'Johnny Harris', videoId: '20CgG5pUv9Q', t: '16:32', seconds: 992, note: 'Route turns into a beaded line with a pin landing at a milestone; the travelled part stays solid.'},
  ],
};

const DEFAULT_POINTS = [[0.08, 0.8], [0.17, 0.62], [0.3, 0.7], [0.41, 0.48], [0.54, 0.58], [0.63, 0.38], [0.77, 0.36], [0.89, 0.2]];

// Catmull-Rom through the waypoints, sampled to a polyline with cumulative length.
function buildRoute(points, W, H) {
  const P = points.map(([x, y]) => [x * W, y * H]);
  const out = [];
  const per = 48;
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || P[i + 1];
    for (let j = 0; j < per; j++) {
      const t = j / per, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)));
    }
  }
  out.push(P[P.length - 1]);
  const L = [0];
  for (let i = 1; i < out.length; i++) L.push(L[i - 1] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]));
  return {pts: out, L, total: L[L.length - 1]};
}

function pointAt(route, f) {
  const d = clamp01(f) * route.total;
  const {pts, L} = route;
  let i = 1;
  while (i < L.length - 1 && L[i] < d) i++;
  const seg = L[i] - L[i - 1] || 1;
  const u = (d - L[i - 1]) / seg;
  return [lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)];
}

// SVG path for the stretch of the route between fractions a and b.
function subPath(route, a, b) {
  if (b <= a) return '';
  const {pts, L, total} = route;
  const da = a * total, db = b * total;
  const s = pointAt(route, a);
  let d = `M${s[0].toFixed(1)},${s[1].toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) if (L[i] > da && L[i] < db) d += ` L${pts[i][0].toFixed(1)},${pts[i][1].toFixed(1)}`;
  const e = pointAt(route, b);
  return `${d} L${e[0].toFixed(1)},${e[1].toFixed(1)}`;
}

// Faint topographic contours so the ground reads as a map, not a slide.
function Contours({color, W, H}) {
  const paths = useMemo(() => {
    const r = prng(41);
    const centers = [[0.2, 0.3], [0.62, 0.78], [0.86, 0.12], [0.45, 0.2]];
    const out = [];
    centers.forEach(([cx, cy], ci) => {
      const ph1 = r() * 6.28, ph2 = r() * 6.28;
      for (let k = 1; k <= 6; k++) {
        const base = (60 + k * 62) * (0.8 + ci * 0.12);
        let d = '';
        for (let a = 0; a <= 64; a++) {
          const th = (a / 64) * Math.PI * 2;
          const rr = base * (1 + 0.13 * Math.sin(3 * th + ph1 + k * 0.3) + 0.07 * Math.sin(5 * th + ph2));
          const x = cx * W + Math.cos(th) * rr * 1.3, y = cy * H + Math.sin(th) * rr * 0.8;
          d += `${a ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
        }
        out.push(d + 'Z');
      }
    });
    return out;
  }, [W, H]);
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
      {paths.map((d, i) => <path key={i} d={d} fill="none" stroke={color} strokeWidth={1.4} />)}
    </svg>
  );
}

export default function RouteProgress({
  theme: th = 'studio', points = DEFAULT_POINTS, progress = 1, milestones = [], originLabel = '', destLabel = '',
  hereLabel = '', title = '', drawDur = 2.6, pulses = 2,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const s = useTimeScale(7);
  const {width: W, height: H} = useVideoConfig();
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const pts = points && points.length >= 2 ? points : DEFAULT_POINTS;
  const route = useMemo(() => buildRoute(pts, W, H), [JSON.stringify(pts), W, H]);
  const prog = clamp01(progress);

  const neon = theme.glow(c.accent) !== 'none';
  const soft = !neon && theme.shadow !== 'none';
  const round = theme.radius.pill > 10;

  // Timeline (design seconds, compressed for short Sequences).
  const bgIn = ramp(t, 0, s(0.35));
  const titleIn = ramp(t, s(0.1), s(0.45));
  const planF = ramp(t, s(0.2), s(1.1), easeInOut);
  const ringAt = s(0.25);
  const pulseGap = s(0.45);
  const lineAt = ringAt + pulses * pulseGap;
  const travel = Math.max(0.3, s(drawDur) * Math.max(0.35, prog));
  const headF = prog * ramp(t, lineAt, travel, easeInOut);
  const arrived = ramp(t, lineAt + travel, s(0.35));
  const destPop = springAt(t, s(1.05), {damping: 12, stiffness: 190, fps});
  const exit = ramp(t, dur - 0.45, 0.45, easeIn);

  // Camera: settles out from a slight push-in and leans toward the line head.
  const head = pointAt(route, Math.max(0.0001, headF));
  const camK = ramp(t, 0, s(4.2), easeInOut);
  const cam = lerp(1.07, 1.0, camK);
  const lean = 0.035 * (1 - camK * 0.6);
  const camX = (W / 2 - head[0]) * lean, camY = (H / 2 - head[1]) * lean;

  const origin = pointAt(route, 0);
  const dest = pointAt(route, 1);
  const lineW = 8;
  const doneD = subPath(route, 0, headF);
  const tailD = subPath(route, Math.max(0, headF - 160 / route.total), headF);
  const aheadD = subPath(route, headF, planF);
  const moving = headF > 0.001 && arrived < 1;

  const labelStyle = (color, extra = {}) => font(theme, 'body', {
    position: 'absolute', fontSize: 40, fontWeight: 700, color, whiteSpace: 'nowrap', maxWidth: 380, overflow: 'hidden', textOverflow: 'ellipsis',
    textShadow: soft ? '0 2px 12px rgba(0,0,0,.45)' : 'none', ...extra,
  });

  // A ring marker (origin pulse, "you are here").
  const Ring = ({x, y, k, size = 70, color = c.accent}) => (
    <div style={{
      position: 'absolute', left: x, top: y, width: size, height: size, transform: `translate(-50%,-50%) scale(${0.35 + k * 1.4})`,
      borderRadius: round ? '50%' : 0, border: `${Math.max(2, theme.hairline * 2.5)}px solid ${color}`, opacity: (1 - k) * 0.9,
    }} />
  );

  return (
    <AbsoluteFill style={{opacity: bgIn * (1 - exit), filter: exit > 0 ? `blur(${exit * 8}px)` : 'none', overflow: 'hidden'}}>
      <SceneBackground theme={theme} />

      <AbsoluteFill style={{transform: `translate(${camX}px, ${camY}px) scale(${cam})`, transformOrigin: `${head[0]}px ${head[1]}px`}}>
        <AbsoluteFill style={{opacity: 0.85 * ramp(t, 0, s(0.8))}}>
          <Contours color={c.line} W={W} H={H} />
        </AbsoluteFill>

        <svg width={W} height={H} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          {neon && (
            <defs>
              <filter id={`rg${id}`} x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="7" result="b" />
                <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
              </filter>
            </defs>
          )}
          {/* The plan: beaded line for the stretch still ahead. */}
          {aheadD && (
            <path d={aheadD} fill="none" stroke={c.textMuted} strokeWidth={9} strokeLinecap="round" strokeDasharray="0 24" opacity={0.85} />
          )}
          {/* Travelled: solid line, soft halo on soft skins, neon glow on neon skins. */}
          {doneD && soft && <path d={doneD} fill="none" stroke={c.accent} strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" opacity={0.18} />}
          {doneD && (
            <path d={doneD} fill="none" stroke={c.accent} strokeWidth={lineW} strokeLinecap="round" strokeLinejoin="round" filter={neon ? `url(#rg${id})` : undefined} />
          )}
          {/* Comet head: the newest stretch burns brighter while the line moves. */}
          {tailD && moving && (
            <path d={tailD} fill="none" stroke={neon ? '#ffffff' : c.accent2} strokeWidth={lineW - 2} strokeLinecap="round" strokeLinejoin="round" opacity={0.85 * (1 - arrived)} />
          )}
        </svg>

        {/* Origin: pulsing ring, then a solid dot. */}
        {Array.from({length: Math.max(0, pulses)}, (_, i) => {
          const k = ramp(t, ringAt + i * pulseGap, pulseGap * 1.6, easeOut);
          return k > 0 && k < 1 ? <Ring key={i} x={origin[0]} y={origin[1]} k={k} /> : null;
        })}
        <div style={{
          position: 'absolute', left: origin[0], top: origin[1], width: 26, height: 26, transform: `translate(-50%,-50%) scale(${springAt(t, ringAt, {damping: 12, stiffness: 200, fps})})`,
          borderRadius: round ? '50%' : 0, background: c.text, boxShadow: `0 0 0 6px ${c.accent}${neon ? `, 0 0 24px ${c.accent}` : ''}`,
        }} />
        {originLabel && (
          <div style={labelStyle(c.text, {left: origin[0] - 10, top: origin[1] + 34, opacity: ramp(t, ringAt + 0.1, s(0.4)), maxWidth: 300})}>{originLabel}</div>
        )}

        {/* Milestones: hollow until the line reaches them, then a pin lands. */}
        {milestones.map((m, i) => {
          const at = clamp01(m.at);
          const [x, y] = pointAt(route, at);
          const shown = planF >= at ? 1 : 0;
          const appear = ramp(t, s(0.2) + s(1.1) * at, s(0.3));
          const passed = prog >= at;
          const hitT = lineAt + travel * (prog > 0 ? at / prog : 0);
          const land = passed ? springAt(t, hitT, {damping: 9, stiffness: 210, fps}) : 0;
          const lit = passed && t >= hitT;
          const pinY = y - 18 - 22 * Math.min(1, land);
          return (
            <React.Fragment key={i}>
              <div style={{
                position: 'absolute', left: x, top: y, width: 20, height: 20, transform: `translate(-50%,-50%) scale(${appear * shown})`,
                borderRadius: round ? '50%' : 0, background: lit ? c.accent : c.bg, border: `3px solid ${lit ? c.accent : c.textMuted}`,
              }} />
              {lit && (
                <div style={{position: 'absolute', left: x, top: pinY, transform: `translate(-50%,-100%) scale(${Math.max(0, land)})`, transformOrigin: '50% 100%', display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
                  <div style={{width: 30, height: 30, borderRadius: round ? '50%' : 0, background: c.text, border: `7px solid ${c.accent}`, boxShadow: neon ? `0 0 18px ${c.accent}` : 'none'}} />
                  <div style={{width: 3, height: 18, background: c.text}} />
                </div>
              )}
              {m.label && (
                <div style={labelStyle(lit ? c.text : c.textMuted, {
                  left: x, top: y - (lit ? 104 : 64), transform: 'translate(-50%,-100%)', fontSize: 36, maxWidth: 340,
                  opacity: appear * shown,
                })}>{m.label}</div>
              )}
            </React.Fragment>
          );
        })}

        {/* Destination. */}
        <div style={{
          position: 'absolute', left: dest[0], top: dest[1], width: 46, height: 46, transform: `translate(-50%,-50%) scale(${Math.max(0, destPop)})`,
          borderRadius: round ? '50%' : 0, border: `4px solid ${prog >= 1 && arrived > 0.5 ? c.accent : c.text}`, background: c.bg,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <div style={{width: 16, height: 16, borderRadius: round ? '50%' : 0, background: prog >= 1 && arrived > 0.5 ? c.accent : c.text}} />
        </div>
        {destLabel && (
          <div style={labelStyle(c.text, {left: dest[0], top: dest[1] - 44, transform: 'translate(-50%,-100%)', opacity: clamp01(destPop), maxWidth: 360})}>{destLabel}</div>
        )}

        {/* Head: bright dot while travelling, then a "you are here" pulse if the route is unfinished. */}
        {headF > 0.001 && (
          <div style={{
            position: 'absolute', left: head[0], top: head[1], width: 22, height: 22, transform: 'translate(-50%,-50%)',
            borderRadius: round ? '50%' : 0, background: c.text, boxShadow: `0 0 0 5px ${c.accent}${neon ? `, 0 0 30px 6px ${c.accent}` : ''}`,
          }} />
        )}
        {prog < 1 && arrived > 0 && [0, 1].map((i) => {
          const k = ((t - (lineAt + travel) - i * 0.6) / 1.2) % 1;
          return t - (lineAt + travel) - i * 0.6 > 0 ? <Ring key={`h${i}`} x={head[0]} y={head[1]} k={k} size={60} /> : null;
        })}
        {prog < 1 && hereLabel && (() => {
          const k = springAt(t, lineAt + travel, {damping: 13, stiffness: 200, fps});
          // Hang the tag off the route on its lower side, along the normal, so it never sits on the line.
          const a0 = pointAt(route, Math.max(0, prog - 0.01)), a1 = pointAt(route, Math.min(1, prog + 0.01));
          const tl = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]) || 1;
          let nx = -(a1[1] - a0[1]) / tl, ny = (a1[0] - a0[0]) / tl;
          if (ny < 0) { nx = -nx; ny = -ny; }
          const reach = 92 * Math.max(0, Math.min(1.08, k));
          return (
            <>
              <svg width={W} height={H} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
                <line x1={head[0] + nx * 18} y1={head[1] + ny * 18} x2={head[0] + nx * reach} y2={head[1] + ny * reach} stroke={c.accent} strokeWidth={Math.max(2, theme.hairline * 2.5)} />
              </svg>
              <div style={font(theme, 'label', {
                position: 'absolute', left: head[0] + nx * reach, top: head[1] + ny * reach, transform: `translate(${nx >= 0 ? '-12%' : '-88%'}, 0) scale(${Math.max(0, k)})`, transformOrigin: '50% 0%',
                background: c.accent, color: c.onAccent, fontSize: 26, padding: '11px 20px', borderRadius: theme.radius.pill > 10 ? theme.radius.small : theme.radius.pill,
                whiteSpace: 'nowrap', boxShadow: neon ? `0 0 22px ${c.accent}` : 'none',
              })}>{hereLabel}</div>
            </>
          );
        })()}
      </AbsoluteFill>

      {title && (
        <div style={font(theme, 'display', {
          position: 'absolute', left: 140, top: 96, fontSize: 72, lineHeight: 1.05, color: c.text, maxWidth: 900,
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', opacity: titleIn, transform: `translateY(${(1 - titleIn) * 16}px)`,
        })}>{title}</div>
      )}
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <RouteProgress
      theme={theme}
      title="Customer journey"
      originLabel="Sign up"
      destLabel="Renewal"
      progress={0.66}
      hereLabel="You are here"
      milestones={[{at: 0.22, label: 'Onboarded'}, {at: 0.47, label: 'First workflow'}, {at: 0.8, label: 'Upgrade'}]}
    />
  );
}
