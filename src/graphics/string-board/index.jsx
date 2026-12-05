import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, useTimeScale, ramp, springAt, easeInOut, easeIn, prng} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {Icon} from './icons.jsx';

export const meta = {
  slug: 'string-board',
  name: 'String Board',
  category: 'Diagrams',
  kind: 'scene',
  purpose: 'An investigation board: label cards and photo cards get pinned one by one, and strings pull taut between them as each relationship is named. At the end one node and its strings light up, so the viewer sees what everything hangs on.',
  whenToUse: 'When you trace who controls what or what depends on what: an org chart of agents and the data they touch, who owns which company, which tools feed a workflow. Reveal order follows your script; set highlight when you land the point ("and all of it runs on one spreadsheet").',
  avoid: 'More than about 12 nodes or 14 strings in one board (split it). Labels longer than 3 words. Pure sequences (use keyword-chain or trigger-flow).',
  durationInFrames: 270,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'title', type: 'string', default: "''", description: 'Optional heading top-left.'},
    {name: 'nodes', type: '{id: string, label: string, sub?: string, kind?: "label" | "photo", icon?: string, image?: src | ReactNode, x: number, y: number, group?: number}[]', default: '[]', description: 'Cards in reveal order. x, y (0..1 of the frame) is where the card is pinned; it hangs below that point. group picks the skin tint. Photo cards show image, or an icon (user, bot, store, doc...).'},
    {name: 'links', type: '{from: string, to: string, label?: string}[]', default: '[]', description: 'Strings between node ids. Each draws once both cards are up. label puts a small tag on the string (e.g. "owns 40%").'},
    {name: 'highlight', type: 'string | string[] | null', default: 'null', description: 'Node id(s) that light up at the end with their strings; the rest dim.'},
    {name: 'texture', type: "'none' | 'cork'", default: "'none'", description: "Board surface. 'none' uses the skin ground; 'cork' is a literal cork board with torn-paper labels."},
    {name: 'nodeGap', type: 'number', default: '0.38', description: 'Seconds between cards being pinned.'},
  ],
  sources: [{creator: 'How Money Works', videoId: 'FhVbxweMaWM', t: '1:54', seconds: 114, note: 'Cork board: a torn-paper title drops in with a red pushpin, children appear row by row and red strings draw from parent pin to each child (~0.4 s each, 0.1 s stagger); board later pans to new clusters. Also 5:13, 6:46, 7:18.'}],
};

const PHOTO_W = 250;
const PHOTO_IMG = 212;
const PHOTO_H = PHOTO_IMG + 19 + 68;
const LABEL_FS = 38;

// Card box (relative to its pin) so string anchors are exact.
function cardBox(n) {
  if (n.kind === 'photo') return {w: PHOTO_W, h: PHOTO_H};
  const tw = String(n.label || '').length * LABEL_FS * 0.64;
  const w = Math.max(190, Math.min(470, tw + 64));
  const lines = tw > w - 64 ? 2 : 1;
  return {w, h: lines * LABEL_FS * 1.15 + 50 + (n.sub ? 34 : 0), lines};
}

// Torn edge for paper labels (cork mode only).
function tornPath(seed, w, h) {
  const r = prng(seed);
  const pts = [];
  const steps = Math.max(6, Math.round(w / 22));
  for (let i = 0; i <= steps; i += 1) pts.push(`${((i / steps) * 100).toFixed(2)}% ${(r() * 5).toFixed(2)}px`);
  for (let i = steps; i >= 0; i -= 1) pts.push(`${((i / steps) * 100).toFixed(2)}% calc(100% - ${(r() * 6).toFixed(2)}px)`);
  return `polygon(${pts.join(',')})`;
}

export default function StringBoard({
  theme: th = 'studio', title = '', nodes = [], links = [], highlight = null, texture = 'none', nodeGap = 0.38,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const s = useTimeScale(9);
  const cork = texture === 'cork';
  const glowy = theme.glow(c.accent) !== 'none';
  const tints = c.tints && c.tints.length ? c.tints : [c.surface2];
  const pinColor = c.negative;
  const ink = c.bg;
  const list = nodes.slice(0, 16);
  const idx = Object.fromEntries(list.map((n, i) => [n.id, i]));
  const hlSet = new Set(highlight == null ? [] : Array.isArray(highlight) ? highlight : [highlight]);
  const strings = links.filter((l) => idx[l.from] != null && idx[l.to] != null).slice(0, 20);

  // ---- Timeline (design seconds) ------------------------------------------
  const bgIn = ramp(t, 0, s(0.35));
  const titleIn = ramp(t, s(0.1), s(0.45));
  const nodeAt = (i) => s(0.3) + i * s(nodeGap);
  const seen = {};
  const linkAt = strings.map((l) => {
    const base = Math.max(nodeAt(idx[l.from]), nodeAt(idx[l.to])) + s(0.3);
    const k = Math.round(base * 100);
    seen[k] = (seen[k] || 0) + 1;
    return base + (seen[k] - 1) * s(0.1);
  });
  const lastLink = strings.length ? Math.max(...linkAt) + s(0.45) : nodeAt(list.length - 1) + s(0.4);
  const hlAt = Math.max(lastLink, nodeAt(list.length - 1) + s(0.4)) + s(0.5);
  const hl = hlSet.size ? ramp(t, hlAt, s(0.45), easeInOut) : 0;
  const exit = ramp(t, dur - 0.5, 0.45, easeIn);
  const push = 1 + 0.03 * easeInOut(Math.min(1, t / Math.max(1, dur)));

  // ---- Geometry -------------------------------------------------------------
  const P = list.map((n) => ({x: n.x * 1920, y: n.y * 1080, ...cardBox(n)}));
  const anchors = strings.map((l) => {
    const a = P[idx[l.from]], b = P[idx[l.to]];
    // Strings leave the bottom of the upper card and meet the pin of the lower one.
    const down = b.y >= a.y;
    const top = down ? a : b, low = down ? b : a;
    const p0 = {x: top.x, y: top.y + top.h - 8};
    const p1 = {x: low.x, y: low.y};
    return down ? [p0, p1] : [p1, p0];
  });
  const isHlLink = (l) => hlSet.has(l.from) || hlSet.has(l.to);

  const rot = list.map((n, i) => {
    const r = prng(101 + i * 13);
    return (r() - 0.5) * (cork ? 5 : 3.2);
  });

  const board = cork ? (
    <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 80% at 50% 45%, #c39466 0%, #a97a4d 70%, #8a6038 100%)'}}>
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        <filter id="sb-cork"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" /><feColorMatrix values="0 0 0 0 0.25  0 0 0 0 0.15  0 0 0 0 0.06  0 0 0 1.4 -0.55" /></filter>
        <rect width="100%" height="100%" filter="url(#sb-cork)" opacity="0.75" />
      </svg>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 75% 75% at 50% 48%, transparent 55%, rgba(0,0,0,.35) 100%)'}} />
    </AbsoluteFill>
  ) : (
    <SceneBackground theme={theme} />
  );

  const pin = (x, y, k, key, lit) => (
    <div key={key} style={{
      position: 'absolute', left: x, top: y, width: 24, height: 24, borderRadius: '50%',
      transform: `translate(-50%,-50%) scale(${Math.max(0, k)})`,
      background: `radial-gradient(circle at 35% 32%, ${c.text} 0%, ${lit ? c.accent : pinColor} 34%, ${lit ? c.accent : pinColor} 70%)`,
      boxShadow: theme.shadow !== 'none' ? '0 4px 6px rgba(0,0,0,.45)' : `0 0 0 2px ${c.bg}`,
    }} />
  );

  // Pins appear where strings attach.
  const pinSpots = [];
  anchors.forEach(([a, b], j) => {
    pinSpots.push({...a, at: linkAt[j], lit: isHlLink(strings[j])});
    pinSpots.push({...b, at: linkAt[j] + s(0.35), lit: isHlLink(strings[j])});
  });

  return (
    <AbsoluteFill style={{opacity: bgIn * (1 - exit), filter: exit > 0 ? `blur(${exit * 8}px)` : 'none', overflow: 'hidden'}}>
      {board}

      <AbsoluteFill style={{transform: `scale(${push})`, transformOrigin: '45% 45%'}}>
        {title && (
          <div style={font(theme, 'display', {
            position: 'absolute', left: 120, top: 66, maxWidth: 1000, fontSize: 56, lineHeight: 1.05, color: cork ? '#1c1208' : c.text,
            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', opacity: titleIn, transform: `translateY(${(1 - titleIn) * 16}px)`,
          })}>{title}</div>
        )}

        {/* Strings (under the cards, over the board) */}
        <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          {strings.map((l, j) => {
            const k = ramp(t, linkAt[j], s(0.45), easeInOut);
            if (k <= 0) return null;
            const [a, b] = anchors[j];
            const len = Math.hypot(b.x - a.x, b.y - a.y);
            const sag = Math.min(70, len * 0.09) * (1 - Math.abs(b.y - a.y) / Math.max(1, len) * 0.6);
            const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2 + sag;
            const d = `M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`;
            const lit = isHlLink(l) ? hl : 0;
            const dim = hlSet.size && !isHlLink(l) ? hl * 0.6 : 0;
            const col = lit > 0.5 ? c.accent : pinColor;
            return (
              <g key={j} opacity={1 - dim}>
                {theme.shadow !== 'none' && (
                  <path d={d} transform="translate(3 6)" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - k} stroke="rgba(0,0,0,.28)" strokeWidth={4} fill="none" strokeLinecap="round" />
                )}
                <path d={d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - k} stroke={col} strokeWidth={4 + lit * 2} fill="none" strokeLinecap="round"
                  style={{filter: lit > 0.5 && glowy ? `drop-shadow(0 0 8px ${c.accent})` : 'none'}} />
              </g>
            );
          })}
        </svg>

        {/* Cards */}
        {list.map((n, i) => {
          const p = P[i];
          const k = springAt(t, nodeAt(i), {damping: 15, stiffness: 170, fps});
          if (k <= 0) return null;
          const isHl = hlSet.has(n.id);
          const on = isHl ? hl : 0;
          const dim = hlSet.size && !isHl ? hl * 0.45 : 0;
          const tint = tints[(n.group ?? 0) % tints.length];
          const photo = n.kind === 'photo';
          const settle = Math.min(1, k);
          return (
            <div key={n.id || i} style={{
              position: 'absolute', left: p.x - p.w / 2, top: p.y - 16, width: p.w, height: p.h,
              opacity: Math.min(1, k * 1.6),
              transform: `translateY(${(1 - settle) * -46}px) rotate(${rot[i] + (1 - settle) * 5}deg) scale(${(1.06 - 0.06 * k) * (1 + on * 0.05)})`,
              transformOrigin: '50% 0%',
              filter: `${theme.shadow !== 'none' ? 'drop-shadow(0 10px 14px rgba(0,0,0,.35)) ' : ''}brightness(${1 - dim}) saturate(${1 - dim * 0.6})`,
            }}>
              <div style={{
                position: 'absolute', inset: 0, background: photo ? c.text : tint,
                borderRadius: cork ? 0 : photo ? theme.radius.small : theme.radius.small,
                clipPath: cork && !photo ? tornPath(7 + i * 3, p.w, p.h) : 'none',
                outline: on > 0.5 ? `${theme.hairline * 4}px solid ${c.accent}` : 'none', outlineOffset: 6,
                boxShadow: on > 0.5 && glowy ? `0 0 34px ${c.accent}` : 'none',
              }} />
              {photo ? (
                <div style={{position: 'absolute', inset: 0, padding: 19, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
                  <div style={{width: PHOTO_IMG, height: PHOTO_IMG, background: tint, borderRadius: cork ? 0 : Math.max(0, theme.radius.small - 4), overflow: 'hidden', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                    {n.image ? <Media src={n.image} /> : <Icon name={n.icon || 'user'} size={PHOTO_IMG * 0.55} color={ink} stroke={1.6} />}
                  </div>
                  <div style={font(theme, 'body', {fontSize: Math.min(30, (PHOTO_W - 26) / (Math.max(1, String(n.label).length) * 0.6)), fontWeight: 800, color: ink, marginTop: 14, maxWidth: PHOTO_W - 20, textAlign: 'center', lineHeight: 1.1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'})}>{n.label}</div>
                </div>
              ) : (
                <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px 30px 12px'}}>
                  <div style={font(theme, 'display', {
                    fontSize: LABEL_FS, lineHeight: 1.15, color: ink, textAlign: 'center', textTransform: cork ? 'uppercase' : 'none',
                    display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
                  })}>{n.label}</div>
                  {n.sub && <div style={font(theme, 'label', {fontSize: 21, color: ink, opacity: 0.7, marginTop: 6, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: p.w - 40})}>{n.sub}</div>}
                </div>
              )}
            </div>
          );
        })}

        {/* Pins: the card's own pin, plus one wherever a string attaches */}
        {list.map((n, i) => pin(P[i].x, P[i].y, springAt(t, nodeAt(i) + s(0.18), {damping: 10, stiffness: 240, fps}), `n${i}`, hlSet.has(n.id) && hl > 0.5))}
        {pinSpots.map((sp, j) => pin(sp.x, sp.y, springAt(t, sp.at, {damping: 10, stiffness: 240, fps}), `s${j}`, sp.lit && hl > 0.5))}

        {/* String tags */}
        {strings.map((l, j) => {
          if (!l.label) return null;
          const k = ramp(t, linkAt[j] + s(0.35), s(0.3));
          if (k <= 0) return null;
          const [a, b] = anchors[j];
          const len = Math.hypot(b.x - a.x, b.y - a.y);
          const sag = Math.min(70, len * 0.09) * (1 - Math.abs(b.y - a.y) / Math.max(1, len) * 0.6);
          const mx = 0.25 * a.x + 0.5 * ((a.x + b.x) / 2) + 0.25 * b.x;
          const my = 0.25 * a.y + 0.5 * ((a.y + b.y) / 2 + sag) + 0.25 * b.y;
          const lit = isHlLink(l) ? hl : 0;
          const dim = hlSet.size && !isHlLink(l) ? hl * 0.6 : 0;
          return (
            <div key={`t${j}`} style={font(theme, 'label', {
              position: 'absolute', left: mx, top: my, transform: `translate(-50%,-50%) scale(${0.85 + 0.15 * k})`, opacity: k * (1 - dim),
              fontSize: 22, color: lit > 0.5 ? c.onAccent : c.text, background: lit > 0.5 ? c.accent : c.surface,
              border: `${theme.hairline}px solid ${c.line}`, borderRadius: theme.radius.pill, padding: '7px 14px', whiteSpace: 'nowrap',
            })}>{l.label}</div>
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <StringBoard
      theme={theme}
      nodes={[
        {id: 'you', label: 'You', kind: 'photo', icon: 'user', x: 0.46, y: 0.055, group: 0},
        {id: 'inbox', label: 'Inbox agent', kind: 'photo', icon: 'bot', x: 0.13, y: 0.38, group: 1},
        {id: 'listing', label: 'Listing agent', kind: 'photo', icon: 'bot', x: 0.355, y: 0.38, group: 1},
        {id: 'ads', label: 'Ads agent', kind: 'photo', icon: 'bot', x: 0.58, y: 0.38, group: 1},
        {id: 'reorder', label: 'Reorder agent', kind: 'photo', icon: 'bot', x: 0.805, y: 0.38, group: 1},
        {id: 'support', label: 'Support inbox', x: 0.15, y: 0.79, group: 2},
        {id: 'catalog', label: 'Product catalog', x: 0.42, y: 0.79, group: 4},
        {id: 'stock', label: 'Stock sheet', x: 0.655, y: 0.79, group: 2},
      ]}
      links={[
        {from: 'you', to: 'inbox'}, {from: 'you', to: 'listing'}, {from: 'you', to: 'ads'}, {from: 'you', to: 'reorder'},
        {from: 'inbox', to: 'support'}, {from: 'listing', to: 'catalog'}, {from: 'ads', to: 'catalog'},
        {from: 'reorder', to: 'stock'}, {from: 'listing', to: 'stock'}, {from: 'reorder', to: 'catalog'},
      ]}
      highlight="catalog"
    />
  );
}
