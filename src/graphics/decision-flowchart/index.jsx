import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, useTimeScale, ramp, springAt, easeOut, easeInOut, easeIn, clamp01, lerp} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';
import {Icon} from './icons.jsx';
import {densify, measure, pointAt, partialD, arrowHead} from './geom.js';

export const meta = {
  slug: 'decision-flowchart',
  name: 'Decision Flowchart',
  category: 'Diagrams',
  kind: 'scene',
  purpose: 'A decision rule built one hop at a time: each arrow draws into the next box or question diamond, Yes and No branches split off, and the camera eases out as the chart grows. At the end the path actually taken lights up and the rest dims.',
  whenToUse: 'When you walk through how an agent or a person decides: "a ticket comes in; is it a refund? if not, the agent replies; if it is and it is under $50, it refunds on its own". Build order follows the node list, so order it the way you say it.',
  avoid: 'More than about 8 nodes, or questions longer than three or four words. Linear processes with no branches (use trigger-flow).',
  durationInFrames: 210,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'nodes', type: "{id: string, text: string, type?: 'start' | 'step' | 'question' | 'end', col: number, row: number, icon?: string}[]", default: '[]', description: 'Boxes on a grid (col may be negative; rows go down). Appear in array order, each as the arrow into it lands. icon: small glyph on start/step boxes (mail, cart, bot, ...).'},
    {name: 'edges', type: "{from: string, to: string, label?: string, kind?: 'yes' | 'no'}[]", default: '[]', description: 'Arrows. label "Yes"/"No" colours the branch (kind overrides). An edge to a higher row routes round the side as a loop-back.'},
    {name: 'path', type: 'string[]', default: '[]', description: 'Node ids of the path taken. Lit at the end while everything else dims. Empty skips the highlight.'},
    {name: 'gap', type: 'number', default: '0.6', description: 'Seconds per build hop. Match to speech.'},
    {name: 'title', type: 'string', default: "''", description: 'Optional heading, top-left (stays put while the chart pans).'},
  ],
  sources: [{creator: 'Ali Abdaal', videoId: 'Y0-xv7bNVvU', t: '16:30', seconds: 990, note: 'Rounded nodes and a question diamond on cream; each node fades up as the arrow draws into it (~0.4 s a hop), then the red "No" arrow and a tinted loop-back box; the chart pans as it grows.'}],
};

const COL_W = 470, ROW_GAP = 84, BOX_H = 100, DIA = 250;

export default function DecisionFlowchart({
  theme: th = 'studio', nodes = [], edges = [], path = [], gap = 0.6, title = '',
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const s = useTimeScale(7);
  const glowy = theme.glow(c.accent) !== 'none';
  const lifted = theme.shadow !== 'none';
  const list = nodes.slice(0, 12);
  const N = Math.max(1, list.length);

  // Geometry in diagram space (origin = grid 0,0).
  const boxW = (nd) => Math.max(270, Math.min(420, 120 + (nd.text || '').length * 19 + (nd.icon ? 60 : 0)));
  // Rows are as tall as their tallest node, so stacked diamonds keep a clear gap.
  const rowH = {};
  list.forEach((nd) => { const r = nd.row || 0; rowH[r] = Math.max(rowH[r] || 0, nd.type === 'question' ? DIA : BOX_H); });
  const rowsSorted = Object.keys(rowH).map(Number).sort((a, b) => a - b);
  const rowY = {};
  rowsSorted.forEach((r, k) => { rowY[r] = k === 0 ? 0 : rowY[rowsSorted[k - 1]] + rowH[rowsSorted[k - 1]] / 2 + rowH[r] / 2 + ROW_GAP; });
  const G = {};
  list.forEach((nd, i) => {
    const q = nd.type === 'question';
    const w = q ? DIA : boxW(nd), h = q ? DIA : BOX_H;
    G[nd.id] = {i, nd, q, x: (nd.col || 0) * COL_W, y: rowY[nd.row || 0], w, h};
  });

  const kindOf = (e) => e.kind || (/^yes/i.test(e.label || '') ? 'yes' : /^no/i.test(e.label || '') ? 'no' : null);
  const edgeCol = (k) => (k === 'yes' ? c.positive : k === 'no' ? c.negative : c.textMuted);

  // Edge routes: vertical, horizontal, elbow, or loop-back round the right side.
  const routes = edges.map((e) => {
    const A = G[e.from], B = G[e.to];
    if (!A || !B) return null;
    let pts;
    if (B.y < A.y - 1) {
      const xr = Math.max(A.x + A.w / 2, B.x + B.w / 2) + 80;
      pts = [[A.x + A.w / 2, A.y], [xr, A.y], [xr, B.y], [B.x + B.w / 2 + 14, B.y]];
    } else if (Math.abs(A.x - B.x) < 1) {
      pts = [[A.x, A.y + A.h / 2], [B.x, B.y - B.h / 2 - 14]];
    } else if (Math.abs(A.y - B.y) < 1) {
      const d = Math.sign(B.x - A.x);
      pts = [[A.x + (d * A.w) / 2, A.y], [B.x - (d * B.w) / 2 - d * 14, B.y]];
    } else {
      const d = Math.sign(B.x - A.x);
      pts = [[A.x + (d * A.w) / 2, A.y], [B.x, A.y], [B.x, B.y - B.h / 2 - 14]];
    }
    return measure(densify(pts, 8));
  });

  // Build timeline: node i lands at at(i); the first edge into it draws just before.
  const at = (i) => s(0.35) + i * s(gap);
  const hop = Math.min(s(0.42), s(gap) * 0.8);
  const inEdge = list.map((nd) => edges.findIndex((e) => e.to === nd.id && G[e.from] && G[e.from].i < G[nd.id].i));
  const edgeStart = edges.map((e, j) => {
    const B = G[e.to], A = G[e.from];
    if (!A || !B) return 0;
    if (inEdge[B.i] === j) return at(B.i) - hop;
    return Math.max(at(A.i), at(B.i)) + s(0.1); // extra links (loop-backs) draw once both ends exist
  });
  const lastAt = at(N - 1);
  const hlAt = lastAt + s(0.55);
  const hl = path.length > 1 ? ramp(t, hlAt, s(0.45), easeInOut) : 0;
  const onPath = new Set(path);
  const pathEdge = (e) => path.some((id, k) => k > 0 && path[k - 1] === e.from && id === e.to);

  // Camera: frames the nodes revealed so far, easing as the chart grows.
  const bbox = (count) => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    list.slice(0, Math.max(1, count)).forEach((nd) => {
      const g = G[nd.id];
      x0 = Math.min(x0, g.x - g.w / 2); x1 = Math.max(x1, g.x + g.w / 2);
      y0 = Math.min(y0, g.y - g.h / 2); y1 = Math.max(y1, g.y + g.h / 2);
    });
    // include loop-back rails
    edges.forEach((e, j) => {
      const A = G[e.from], B = G[e.to];
      if (A && B && B.y < A.y - 1 && Math.max(A.i, B.i) < count) x1 = Math.max(x1, Math.max(A.x + A.w / 2, B.x + B.w / 2) + 100);
    });
    return [x0, y0, x1, y1];
  };
  const kc = list.reduce((a, _, i) => a + ramp(t, at(i) - hop, s(Math.max(0.5, gap)), easeInOut), 0);
  const k0 = Math.max(1, Math.floor(kc)), k1 = Math.min(N, k0 + 1), kf = clamp01(kc - k0);
  const b0 = bbox(k0), b1 = bbox(k1);
  const bb = b0.map((v, i) => lerp(v, b1[i], kc >= N ? 0 : kf));
  const top = title ? 200 : 60;
  const area = {cx: 900, cy: top + (1040 - top) / 2, w: 1460, h: 1040 - top};
  const bw = bb[2] - bb[0] + 120, bh = bb[3] - bb[1] + 40;
  const zoom = Math.min(1.12, area.w / bw, area.h / bh);
  const camX = area.cx - ((bb[0] + bb[2]) / 2) * zoom;
  const camY = area.cy - ((bb[1] + bb[3]) / 2) * zoom;

  const bgIn = ramp(t, 0, s(0.35));
  const titleIn = ramp(t, s(0.05), s(0.45));
  const exit = ramp(t, dur - 0.5, 0.45, easeIn);
  const dimOff = (yes) => (hl > 0 ? lerp(1, yes ? 1 : 0.32, hl) : 1);

  return (
    <AbsoluteFill style={{opacity: bgIn * (1 - exit), transform: `scale(${1 - exit * 0.03})`}}>
      <SceneBackground theme={theme} />

      {title && (
        <div style={font(theme, 'display', {position: 'absolute', left: 160, top: 96, fontSize: 60, lineHeight: 1.05, color: c.text, maxWidth: 1200,
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', opacity: titleIn, transform: `translateY(${(1 - titleIn) * 16}px)`})}>{title}</div>
      )}

      <div style={{position: 'absolute', left: 0, top: 0, transform: `translate(${camX}px, ${camY}px) scale(${zoom})`, transformOrigin: '0 0'}}>
        {/* Edges */}
        <svg width={10} height={10} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
          {edges.map((e, j) => {
            const m = routes[j];
            if (!m) return null;
            const k = ramp(t, edgeStart[j], hop, easeInOut);
            if (k <= 0) return null;
            const kind = kindOf(e);
            const lit = path.length > 1 && pathEdge(e);
            const col = lit && hl > 0.5 ? c.accent : edgeCol(kind);
            const end = pointAt(m, k);
            const w = 4 + (lit ? hl * 2 : 0);
            return (
              <g key={j} opacity={dimOff(lit)} style={{filter: lit && hl > 0 ? (glowy ? `drop-shadow(0 0 8px ${c.accent})` : lifted ? 'drop-shadow(0 2px 5px rgba(0,0,0,.4))' : 'none') : 'none'}}>
                <path d={partialD(m, k)} fill="none" stroke={col} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
                <path d={arrowHead(end.x, end.y, end.a, 17, 0.6)} fill="none" stroke={col} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={clamp01((k * m.len) / 40)} />
              </g>
            );
          })}
        </svg>

        {/* Edge labels (Yes / No) */}
        {edges.map((e, j) => {
          const m = routes[j];
          if (!m || !e.label) return null;
          const lin = ramp(t, edgeStart[j] + hop * 0.3, s(0.3));
          if (lin <= 0) return null;
          const p0 = pointAt(m, 0), p1 = pointAt(m, Math.min(1, 46 / Math.max(1, m.len)));
          const vertical = Math.abs(Math.sin(p0.a)) > 0.7;
          const lit = path.length > 1 && pathEdge(e);
          const kind = kindOf(e);
          return (
            <div key={`l${j}`} style={font(theme, 'label', {position: 'absolute', left: vertical ? p1.x + 16 : p1.x, top: vertical ? p1.y : p1.y - 36,
              transform: vertical ? 'translateY(-50%)' : 'translate(-50%,-50%)', fontSize: 24, letterSpacing: '0.06em', whiteSpace: 'nowrap', lineHeight: 1,
              padding: '7px 12px', background: c.surface, border: `${theme.hairline}px solid ${c.line}`, borderRadius: theme.radius.small,
              color: lit && hl > 0.5 ? c.accent : edgeCol(kind), opacity: lin * dimOff(lit)})}>{e.label}</div>
          );
        })}

        {/* Nodes */}
        {list.map((nd, i) => {
          const g = G[nd.id];
          const inP = ramp(t, at(i) - s(0.08), s(0.35), easeOut);
          if (inP <= 0) return null;
          const lit = onPath.has(nd.id) && path.length > 1;
          const isEnd = nd.type === 'end';
          const litEnd = lit && isEnd ? hl : 0;
          const tint = c.tints[i % c.tints.length];
          const bg = isEnd ? tint : c.surface;
          const fg = isEnd ? c.bg : c.text;
          const border = `${Math.max(1, theme.hairline)}px solid ${c.line}`;
          const ring = lit ? hl : 0;
          const len = (nd.text || '').length;
          const common = {position: 'absolute', left: g.x - g.w / 2, top: g.y - g.h / 2, width: g.w, height: g.h, opacity: inP * dimOff(lit),
            transform: `translateY(${(1 - inP) * 18}px) scale(${0.94 + 0.06 * inP})`};
          if (g.q) {
            const side = DIA / Math.SQRT2;
            const words = (nd.text || '').split(/\s+/);
            const longest = Math.max(1, ...words.map((w) => w.length));
            const fs = Math.max(26, Math.min(38, 160 / (longest * 0.56), 2600 / Math.max(1, len * 5)));
            return (
              <div key={nd.id} style={common}>
                <div style={{position: 'absolute', left: (DIA - side) / 2, top: (DIA - side) / 2, width: side, height: side, transform: 'rotate(45deg)',
                  background: c.surface, border, borderRadius: theme.radius.small, boxShadow: theme.shadow}} />
                <div style={{position: 'absolute', left: (DIA - side) / 2, top: (DIA - side) / 2, width: side, height: side, transform: 'rotate(45deg)',
                  border: `3px solid ${c.accent}`, borderRadius: theme.radius.small, opacity: ring, boxShadow: glowy ? `0 0 24px ${c.accent}` : 'none'}} />
                <div style={font(theme, 'body', {position: 'absolute', inset: DIA * 0.17, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center',
                  fontSize: fs, fontWeight: 700, lineHeight: 1.12, color: c.text})}>{nd.text}</div>
              </div>
            );
          }
          const fs = Math.max(26, Math.min(36, ((g.w - (nd.icon ? 120 : 60)) / Math.max(1, len)) * 1.85));
          return (
            <div key={nd.id} style={{...common, borderRadius: nd.type === 'start' ? theme.radius.pill : theme.radius.card, background: bg, border: isEnd ? 'none' : border,
              boxShadow: theme.shadow, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, padding: '0 26px', boxSizing: 'border-box'}}>
              <div style={{position: 'absolute', inset: 0, borderRadius: 'inherit', background: c.accent, opacity: litEnd, boxShadow: glowy && litEnd > 0 ? `0 0 34px ${c.accent}` : 'none'}} />
              <div style={{position: 'absolute', inset: isEnd ? 0 : -1, borderRadius: 'inherit', border: `3px solid ${c.accent}`, opacity: isEnd ? 0 : ring,
                boxShadow: glowy && ring > 0 ? `0 0 22px ${c.accent}` : 'none'}} />
              {nd.icon && (
                <div style={{position: 'relative', width: 52, height: 52, flex: 'none', borderRadius: theme.radius.small, background: isEnd ? 'transparent' : tint,
                  display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                  <Icon name={nd.icon} size={34} color={litEnd > 0.5 ? c.onAccent : c.bg} stroke={3.4} />
                </div>
              )}
              <div style={font(theme, 'body', {position: 'relative', fontSize: fs, fontWeight: 700, color: litEnd > 0.5 ? c.onAccent : fg,
                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'})}>{nd.text}</div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <DecisionFlowchart
      theme={theme}
      nodes={[
        {id: 'ticket', type: 'start', text: 'New ticket', icon: 'mail', col: 0, row: 0},
        {id: 'refund', type: 'question', text: 'Refund request?', col: 0, row: 1},
        {id: 'reply', type: 'end', text: 'Agent replies', col: 1, row: 1},
        {id: 'small', type: 'question', text: 'Under $50?', col: 0, row: 2},
        {id: 'human', type: 'end', text: 'Human review', col: -1, row: 2},
        {id: 'auto', type: 'end', text: 'Auto-refund', col: 0, row: 3},
      ]}
      edges={[
        {from: 'ticket', to: 'refund'},
        {from: 'refund', to: 'reply', label: 'No'},
        {from: 'refund', to: 'small', label: 'Yes'},
        {from: 'small', to: 'human', label: 'No'},
        {from: 'small', to: 'auto', label: 'Yes'},
      ]}
      path={['ticket', 'refund', 'small', 'auto']}
    />
  );
}
