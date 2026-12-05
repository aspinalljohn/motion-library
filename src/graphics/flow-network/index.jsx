import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, useTimeScale, ramp, springAt, easeOut, easeInOut, easeIn, clamp01} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';
import {Icon} from './icons.jsx';
import {densify, quad, trim, measure, pointAt, partialD, arrowHead} from './geom.js';

export const meta = {
  slug: 'flow-network',
  name: 'Flow Network',
  category: 'Diagrams',
  kind: 'scene',
  purpose: 'Shows who pays, ships or sends data to whom. Entity boxes pop in, connectors draw between them, and dots keep flowing along each link in its direction, so money or data visibly moves. A ring layout makes a circular flow read as a loop.',
  whenToUse: 'When you explain a business model or a stack: "the customer pays the store, the store pays the supplier, the 3PL ships it back to the customer", or "the agent pulls orders from the store and pushes POs to the supplier". Use dashed links for weak or optional connections.',
  avoid: 'More than 7 boxes or 9 links (it stops reading). Long box names (one or two words). Step-by-step sequences with a clear start and end (use trigger-flow).',
  durationInFrames: 210,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'nodes', type: '{id: string, label: string, icon?: string, x?: number, y?: number, center?: boolean}[]', default: '[]', description: 'Entities. free layout: x/y are 0-1 across the safe area. ring layout: placed clockwise from the top; center: true puts one in the middle. icon: cart, store, truck, bot, dollar, user, mail, sheet, package, webhook, ...'},
    {name: 'edges', type: '{from: string, to: string, label?: string, dashed?: boolean, both?: boolean}[]', default: '[]', description: 'Links, drawn in order. label: small chip at the middle ("$49"). dashed: weak/optional link. both: dots flow both ways.'},
    {name: 'layout', type: "'free' | 'ring'", default: "'free'", description: 'free: place nodes by x/y. ring: nodes on an ellipse, neighbours joined by arcs (circular flow).'},
    {name: 'routing', type: "'elbow' | 'straight' | 'curve'", default: "'elbow' (free), 'curve' (ring)", description: 'Connector shape. elbow: horizontal then vertical, like a wiring diagram.'},
    {name: 'packets', type: 'number', default: '2', description: 'Dots travelling on each link at once (0 for none).'},
    {name: 'speed', type: 'number', default: '340', description: 'Dot speed in px per second.'},
    {name: 'title', type: 'string', default: "''", description: 'Optional heading, top-left.'},
  ],
  sources: [
    {creator: 'Fireship', videoId: 'sPGzM3ktJVE', t: '7:38', seconds: 458, note: 'Flat coloured boxes joined by orthogonal connectors, yellow dots looping along the links in both directions, one dashed weak link. Repeats at 7:41.'},
    {creator: 'ColdFusion', videoId: 'UWvObtGg6Rk', t: '11:06', seconds: 666, note: 'Circular financing graph: nodes on a ring, edges draw from source to target with arrowheads, small money labels on each edge fade in last, slow push toward one cluster.'},
  ],
};

const SAFE = {x: 150, y: 190, w: 1620, h: 720};

export default function FlowNetwork({
  theme: th = 'studio', nodes = [], edges = [], layout = 'free', routing, packets = 2, speed = 340, title = '',
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const s = useTimeScale(7);
  const glowy = theme.glow(c.accent) !== 'none';
  const lifted = theme.shadow !== 'none';
  const ring = layout === 'ring';
  const route = routing || (ring ? 'curve' : 'elbow');
  const list = nodes.slice(0, 8);

  // Node boxes.
  const ringNodes = list.filter((nd) => !nd.center);
  const ringN = Math.max(1, ringNodes.length);
  const top = title ? 40 : 0;
  const rc = {x: 960, y: 560 + top / 2, rx: 500, ry: 300 - top / 3};
  const boxW = (nd) => Math.max(230, Math.min(400, 110 + (nd.label || '').length * 22 + (nd.icon ? 56 : 0)));
  const boxH = 108;
  const pos = {};
  list.forEach((nd, i) => {
    let x, y, ang = null;
    if (ring) {
      if (nd.center) { x = rc.x; y = rc.y; }
      else {
        const k = ringNodes.indexOf(nd);
        ang = -Math.PI / 2 + (k * Math.PI * 2) / ringN;
        x = rc.x + Math.cos(ang) * rc.rx; y = rc.y + Math.sin(ang) * rc.ry;
      }
    } else {
      x = SAFE.x + (nd.x ?? 0.5) * SAFE.w; y = SAFE.y + top + (nd.y ?? 0.5) * (SAFE.h - top);
    }
    const w = boxW(nd), h = boxH;
    pos[nd.id] = {i, x, y, w, h, ang, rect: {x: x - w / 2, y: y - h / 2, w, h}};
  });

  // Connector paths (centre to centre, trimmed at the boxes).
  const paths = edges.map((e) => {
    const A = pos[e.from], B = pos[e.to];
    if (!A || !B) return null;
    let pts;
    if (ring && A.ang != null && B.ang != null && route === 'curve') {
      // Follow the ellipse between the two nodes, the short way round.
      let d = B.ang - A.ang;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d <= -Math.PI) d += Math.PI * 2;
      pts = Array.from({length: 73}, (_, k) => {
        const a = A.ang + (d * k) / 72;
        return [rc.x + Math.cos(a) * rc.rx, rc.y + Math.sin(a) * rc.ry];
      });
    } else if (route === 'curve' && !(A.ang == null && ring) && !(B.ang == null && ring)) {
      const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
      const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || 1;
      pts = quad([A.x, A.y], [mx - (dy / L) * L * 0.18, my + (dx / L) * L * 0.18], [B.x, B.y]);
    } else if (route === 'elbow' && Math.abs(A.x - B.x) > 8 && Math.abs(A.y - B.y) > 8) {
      pts = densify([[A.x, A.y], [B.x, A.y], [B.x, B.y]], 6);
    } else {
      pts = densify([[A.x, A.y], [B.x, B.y]], 6);
    }
    const tr = trim(pts, A.rect, B.rect, 16);
    return tr.length > 1 ? measure(tr) : null;
  });

  // Timeline.
  const bgIn = ramp(t, 0, s(0.35));
  const titleIn = ramp(t, s(0.05), s(0.45));
  const nodeAt = (i) => s(0.15) + i * s(0.12);
  const edgeAt = (j) => s(0.15) + list.length * s(0.12) + s(0.15) + j * s(0.2);
  const edgeDur = s(0.5);
  const exit = ramp(t, dur - 0.5, 0.45, easeIn);

  const lineCol = c.textMuted;
  const dotFx = glowy ? `drop-shadow(0 0 6px ${c.accent})` : 'none';

  return (
    <AbsoluteFill style={{opacity: bgIn * (1 - exit), transform: `scale(${1 - exit * 0.03})`}}>
      <SceneBackground theme={theme} />

      {title && (
        <div style={font(theme, 'display', {position: 'absolute', left: 160, top: 100, fontSize: 60, lineHeight: 1.05, color: c.text, maxWidth: 1100,
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', opacity: titleIn, transform: `translateY(${(1 - titleIn) * 16}px)`})}>{title}</div>
      )}

      {/* Links + arrowheads + travelling dots */}
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        {edges.map((e, j) => {
          const m = paths[j];
          if (!m) return null;
          const k = ramp(t, edgeAt(j), edgeDur, easeInOut);
          if (k <= 0) return null;
          const end = pointAt(m, 1), start = pointAt(m, 0);
          const headIn = ramp(t, edgeAt(j) + edgeDur * 0.85, s(0.15));
          const flowOn = ramp(t, edgeAt(j) + edgeDur, s(0.3));
          const n = Math.max(0, Math.round(packets));
          const dots = [];
          if (flowOn > 0 && m.len > 0) {
            for (let q = 0; q < n; q++) {
              const back = e.both && q % 2 === 1;
              const u0 = (((t - edgeAt(j) - edgeDur) * speed) / m.len + q / n) % 1;
              const u = back ? 1 - u0 : u0;
              // fade near the ends so dots enter and leave the boxes softly
              const edgeFade = Math.min(1, u0 / 0.08, (1 - u0) / 0.08);
              const p = pointAt(m, u);
              dots.push(<circle key={q} cx={p.x} cy={p.y} r={11} fill={c.accent} stroke={glowy ? 'none' : c.bg} strokeWidth={4} paintOrder="stroke" opacity={flowOn * edgeFade} />);
            }
          }
          return (
            <g key={j}>
              <path d={partialD(m, k)} fill="none" stroke={lineCol} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round"
                strokeDasharray={e.dashed ? '2 13' : undefined} />
              <path d={arrowHead(end.x, end.y, end.a, 17, 0.55)} fill="none" stroke={lineCol} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" opacity={headIn} />
              {e.both && (
                <path d={arrowHead(start.x, start.y, start.a + Math.PI, 17, 0.55)} fill="none" stroke={lineCol} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" opacity={headIn} />
              )}
              <g style={{filter: dotFx}}>{dots}</g>
            </g>
          );
        })}
      </svg>

      {/* Edge labels */}
      {edges.map((e, j) => {
        const m = paths[j];
        if (!m || !e.label) return null;
        const lin = ramp(t, edgeAt(j) + edgeDur * 0.7, s(0.35));
        if (lin <= 0) return null;
        const p = pointAt(m, 0.5);
        return (
          <div key={`l${j}`} style={font(theme, 'label', {position: 'absolute', left: p.x, top: p.y, transform: `translate(-50%,-50%) scale(${0.85 + 0.15 * lin})`, opacity: lin,
            fontSize: 26, letterSpacing: '0.04em', textTransform: 'none', color: c.text, whiteSpace: 'nowrap', padding: '8px 16px',
            background: c.surface2, border: `${theme.hairline}px solid ${c.line}`, borderRadius: theme.radius.small, boxShadow: lifted ? '0 6px 18px rgba(0,0,0,.3)' : 'none'})}>{e.label}</div>
        );
      })}

      {/* Nodes */}
      {list.map((nd, i) => {
        const P = pos[nd.id];
        const pop = springAt(t, nodeAt(i), {damping: 12, stiffness: 200, fps});
        if (pop <= 0) return null;
        const tint = c.tints[i % c.tints.length];
        const fs = Math.max(26, Math.min(36, (P.w - (nd.icon ? 110 : 60)) / Math.max(1, (nd.label || '').length) * 1.7));
        return (
          <div key={nd.id} style={{position: 'absolute', left: P.rect.x, top: P.rect.y, width: P.w, height: P.h, transform: `scale(${pop})`,
            borderRadius: theme.radius.card, background: tint, boxShadow: theme.shadow,
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, padding: '0 26px', boxSizing: 'border-box'}}>
            {nd.icon && <Icon name={nd.icon} size={44} color={c.bg} stroke={3.4} />}
            <div style={font(theme, 'display', {fontSize: fs, lineHeight: 1, color: c.bg, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', textTransform: 'uppercase', letterSpacing: '0.02em'})}>{nd.label}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <FlowNetwork
      theme={theme}
      layout="ring"
      nodes={[
        {id: 'customer', label: 'Customer', icon: 'user'},
        {id: 'store', label: 'Store', icon: 'store'},
        {id: 'supplier', label: 'Supplier', icon: 'package'},
        {id: 'tpl', label: '3PL', icon: 'truck'},
        {id: 'agent', label: 'Agent', icon: 'bot', center: true},
      ]}
      edges={[
        {from: 'customer', to: 'store', label: '$49'},
        {from: 'store', to: 'supplier', label: '$18'},
        {from: 'supplier', to: 'tpl', label: 'Stock'},
        {from: 'tpl', to: 'customer', label: 'Parcel'},
        {from: 'store', to: 'agent', dashed: true},
        {from: 'agent', to: 'supplier', dashed: true},
      ]}
    />
  );
}
