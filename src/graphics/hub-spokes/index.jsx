import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, useTimeScale, ramp, springAt, easeOut, easeInOut, easeIn, clamp01, lerp} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {Icon} from './icons.jsx';

export const meta = {
  slug: 'hub-spokes',
  name: 'Hub & Spokes',
  category: 'Diagrams',
  kind: 'scene',
  purpose: 'One hub (you, your brand, your agent) with satellite cards fanning out around it on dotted spokes. Then a ring around the hub fills into a share chart, the cards resize to their share, and the biggest one lights up so concentration is obvious at a glance.',
  whenToUse: 'When you talk about where something comes from or goes to: revenue by channel, clients of one freelancer, tools one agent touches. Turn on shares when the point is dependence ("64% of sales come from one marketplace").',
  avoid: 'More than 8 satellites, labels longer than 2 words, or shares that do not add up to a whole (leave shares out and it stays a plain hub diagram).',
  durationInFrames: 240,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'title', type: 'string', default: "''", description: 'Optional heading top-left.'},
    {name: 'center', type: '{name: string, role?: string, icon?: string, avatar?: src | ReactNode}', default: "{name: 'You'}", description: 'The hub. avatar (image, video or node) fills the circle; otherwise an icon on a tint.'},
    {name: 'nodes', type: '{label: string, icon?: string | ReactNode, share?: number}[]', default: '[]', description: 'Satellites, placed clockwise from the top. share is a percentage (or any weight) used by the ring and card sizes.'},
    {name: 'showShares', type: 'boolean', default: 'true when any share is set', description: 'Play the ring/share beat: ring fills, cards resize to share, percentages appear.'},
    {name: 'focusIndex', type: 'number | null', default: 'largest share', description: 'Satellite that lights up at the end while the rest dim. null with no shares means no focus.'},
    {name: 'nodeGap', type: 'number', default: '0.12', description: 'Seconds between satellites popping in.'},
  ],
  sources: [{creator: 'Ali Abdaal', videoId: 'vghv2DLGvVg', t: '5:42', seconds: 342, note: 'Profile card centred; ~14 icon tiles pop onto a ring clockwise (0.08 s stagger) with dotted spokes; later tiles change state and the ring becomes a donut with a 90% callout. Continues at 5:46.'}],
};

// Hub sits left of centre so the lower-right corner stays free for a face cam.
const HX = 900;
const HY = 566;
const RX = 650;
const RY = 340;
const RING_R = 172;
const RING_W = 28;

export default function HubSpokes({
  theme: th = 'studio', title = '', center = {name: 'You'}, nodes = [], showShares, focusIndex, nodeGap = 0.12,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const s = useTimeScale(8);
  const glowy = theme.glow(c.accent) !== 'none';
  const round = theme.radius.pill > 10;
  const tints = c.tints && c.tints.length ? c.tints : [c.surface2];
  const list = nodes.slice(0, 8);
  const n = Math.max(1, list.length);
  const shares = list.map((d) => Math.max(0, Number(d.share) || 0));
  const total = shares.reduce((a, b) => a + b, 0);
  const sharesOn = (showShares ?? total > 0) && total > 0;
  const maxShare = Math.max(...shares, 0);
  const autoFocus = sharesOn ? shares.indexOf(maxShare) : null;
  const fIdx = focusIndex === undefined ? autoFocus : focusIndex;
  const hasFocus = fIdx != null && fIdx >= 0 && fIdx < list.length;

  // ---- Timeline (design seconds) ------------------------------------------
  const bgIn = ramp(t, 0, s(0.35));
  const titleIn = ramp(t, s(0.1), s(0.45));
  const hubIn = springAt(t, s(0.12), {damping: 14, stiffness: 160, fps});
  const nameIn = ramp(t, s(0.35), s(0.4));
  const nodeAt = (i) => s(0.6) + i * s(nodeGap);
  const nodesEnd = nodeAt(list.length - 1) + s(0.35);
  const ringAt = nodesEnd + s(0.45);
  const ringDur = s(1.1);
  const ringP = sharesOn ? ramp(t, ringAt, ringDur, easeInOut) : 0;
  const focusAt = (sharesOn ? ringAt + ringDur : nodesEnd) + s(0.55);
  const fk = hasFocus ? ramp(t, focusAt, s(0.45), easeInOut) : 0;
  const fPop = hasFocus ? springAt(t, focusAt, {damping: 10, stiffness: 200, fps}) : 0;
  const exit = ramp(t, dur - 0.5, 0.45, easeIn);

  // ---- Geometry -------------------------------------------------------------
  const step = 360 / n;
  const start = -90 + (n % 2 === 0 ? step / 2 : 0);
  const pos = list.map((_, i) => {
    const a = ((start + i * step) * Math.PI) / 180;
    return {x: HX + RX * Math.cos(a), y: HY + RY * Math.sin(a), a};
  });

  // Share segments around the ring (clockwise from the top).
  const gapDeg = n > 1 ? 2.2 : 0;
  let acc = 0;
  const segs = list.map((_, i) => {
    const sweep = total > 0 ? (shares[i] / total) * 360 : 0;
    const seg = {from: acc, sweep};
    acc += sweep;
    return seg;
  });
  // Ring draws on as one continuous sweep; each segment reveals in turn.
  const sweepNow = ringP * 360;
  const segK = (i) => (segs[i].sweep > 0 ? clamp01((sweepNow - segs[i].from) / segs[i].sweep) : 0);
  const arc = (r, a0, a1) => {
    const p = (a) => [HX + r * Math.cos(((a - 90) * Math.PI) / 180), HY + r * Math.sin(((a - 90) * Math.PI) / 180)];
    const [x0, y0] = p(a0);
    const [x1, y1] = p(a1);
    return `M ${x0} ${y0} A ${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`;
  };

  // Card size: uniform first, then (with shares) grows/shrinks to its share.
  const baseH = 124;
  const labelFs = 34;
  const icSize = baseH * 0.6;
  // Width from the label length so names never truncate in normal use.
  const cardW = list.map((d) => Math.max(250, Math.min(440, icSize + 18 + 24 + (baseH - icSize) / 2 + String(d.label || '').length * labelFs * 0.66)));
  const shareScale = (i) => (sharesOn && maxShare > 0 ? 0.86 + 0.34 * Math.sqrt(shares[i] / maxShare) : 1);

  const centerIcon = center.icon || 'store';

  return (
    <AbsoluteFill style={{opacity: bgIn * (1 - exit), filter: exit > 0 ? `blur(${exit * 8}px)` : 'none'}}>
      <SceneBackground theme={theme} />

      {title && (
        <div style={font(theme, 'display', {
          position: 'absolute', left: 120, top: 66, maxWidth: 1600, fontSize: 56, lineHeight: 1.05, color: c.text,
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          opacity: titleIn, transform: `translateY(${(1 - titleIn) * 16}px)`,
        })}>{title}</div>
      )}

      {/* Spokes: dotted lines from the ring edge to each card */}
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        {pos.map((p, i) => {
          const k = ramp(t, nodeAt(i) + s(0.12), s(0.4), easeOut);
          if (k <= 0) return null;
          const dx = p.x - HX, dy = p.y - HY;
          const len = Math.hypot(dx, dy) || 1;
          const ux = dx / len, uy = dy / len;
          const sc = lerp(1, shareScale(i), ringP);
          const hw = (cardW[i] * sc) / 2 + 14, hh = (baseH * sc) / 2 + 14;
          const cut = Math.min(Math.abs(ux) > 1e-3 ? hw / Math.abs(ux) : 1e9, Math.abs(uy) > 1e-3 ? hh / Math.abs(uy) : 1e9);
          const x0 = HX + ux * (RING_R + RING_W / 2 + 14), y0 = HY + uy * (RING_R + RING_W / 2 + 14);
          const x1 = p.x - ux * cut, y1 = p.y - uy * cut;
          const on = hasFocus && i === fIdx ? fk : 0;
          const dim = hasFocus && i !== fIdx ? fk * 0.6 : 0;
          return (
            <line key={i} x1={x0} y1={y0} x2={lerp(x0, x1, k)} y2={lerp(y0, y1, k)}
              stroke={on > 0.5 ? c.accent : c.textMuted} strokeWidth={on > 0.5 ? 4 : 3.5} strokeLinecap="round"
              strokeDasharray={on > 0.5 ? 'none' : '1 12'} opacity={on > 0.5 ? 1 : 0.75 - dim}
              style={{filter: on > 0.5 && glowy ? `drop-shadow(0 0 6px ${c.accent})` : 'none'}} />
          );
        })}
      </svg>

      {/* Ring: neutral track, share segments draw on clockwise */}
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, overflow: 'visible', opacity: Math.min(1, hubIn * 1.4)}}>
        <circle cx={HX} cy={HY} r={RING_R} fill="none" stroke={c.line} strokeWidth={RING_W} />
        {sharesOn && segs.map((sg, i) => {
          const k = segK(i);
          if (k <= 0 || sg.sweep <= 0) return null;
          const a0 = sg.from + gapDeg / 2;
          const a1 = sg.from + Math.max(gapDeg / 2 + 0.01, sg.sweep * k - gapDeg / 2);
          const isF = hasFocus && i === fIdx;
          const col = isF && fk > 0.5 ? c.accent : tints[(i + 1) % tints.length];
          const dim = hasFocus && !isF ? fk * 0.55 : 0;
          return (
            <path key={i} d={arc(RING_R + (isF ? fk * 6 : 0), a0, a1)} fill="none" stroke={col}
              strokeWidth={RING_W + (isF ? fk * 12 : 0)} strokeLinecap="butt" opacity={1 - dim}
              style={{filter: isF && glowy && fk > 0.5 ? `drop-shadow(0 0 10px ${c.accent})` : 'none'}} />
          );
        })}
      </svg>

      {/* Hub */}
      <div style={{
        position: 'absolute', left: HX, top: HY, width: (RING_R - RING_W / 2 - 14) * 2, height: (RING_R - RING_W / 2 - 14) * 2,
        transform: `translate(-50%,-50%) scale(${Math.max(0, hubIn)})`, borderRadius: '50%', overflow: 'hidden',
        background: tints[0], display: 'flex', alignItems: 'center', justifyContent: 'center',
        boxShadow: theme.shadow,
      }}>
        {center.avatar ? <Media src={center.avatar} /> : <Icon name={centerIcon} size={110} color={c.bg} stroke={1.8} />}
      </div>
      <div style={{
        position: 'absolute', left: HX - 260, width: 520, top: HY + RING_R + RING_W / 2 + 18, textAlign: 'center',
        opacity: nameIn, transform: `translateY(${(1 - nameIn) * 10}px)`,
      }}>
        <div style={font(theme, 'display', {fontSize: 48, lineHeight: 1.05, color: c.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'})}>{center.name}</div>
        {center.role && <div style={font(theme, 'label', {fontSize: 23, color: c.textMuted, marginTop: 8, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'})}>{center.role}</div>}
      </div>

      {/* Satellite cards */}
      {list.map((d, i) => {
        const p = pos[i];
        const k = springAt(t, nodeAt(i), {damping: 13, stiffness: 190, fps});
        if (k <= 0) return null;
        const out = Math.min(1, k);
        const x = lerp(HX + (p.x - HX) * 0.72, p.x, out);
        const y = lerp(HY + (p.y - HY) * 0.72, p.y, out);
        const isF = hasFocus && i === fIdx;
        const on = isF ? fk : 0;
        const dim = hasFocus && !isF ? fk * 0.4 : 0;
        const pop = isF && fPop > 1 ? (fPop - 1) * 0.4 : 0;
        const sc = lerp(1, shareScale(i), easeInOut(segK(i))) * (1 + on * 0.06 + pop);
        const shareIn = sharesOn ? ramp(t, ringAt + (segs[i].from / 360) * ringDur, s(0.35)) : 0;
        const tint = tints[(i + 1) % tints.length];
        const ic = icSize;
        const pct = total > 0 ? Math.round((shares[i] / total) * 100) : 0;
        return (
          <div key={i} style={{
            position: 'absolute', left: x, top: y, width: cardW[i], height: baseH,
            transform: `translate(-50%,-50%) scale(${Math.max(0, k) * sc})`, opacity: Math.min(1, k * 1.5) * (1 - dim),
            borderRadius: theme.radius.card, background: c.surface,
            border: `${theme.hairline * (on > 0.5 ? 2.5 : 1)}px solid ${on > 0.5 ? c.accent : c.line}`,
            boxShadow: on > 0.5 && glowy ? `0 0 30px ${c.accent}88` : theme.shadow,
            display: 'flex', alignItems: 'center', gap: 18, padding: `0 20px 0 ${(baseH - ic) / 2}px`,
          }}>
            <div style={{width: ic, height: ic, borderRadius: theme.radius.small, background: on > 0.5 ? c.accent : tint, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>
              <Icon name={d.icon || 'sparkle'} size={ic * 0.5} color={on > 0.5 ? c.onAccent : c.bg} stroke={2.2} />
            </div>
            <div style={{minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
              <div style={font(theme, 'body', {fontSize: labelFs, fontWeight: 700, lineHeight: 1.1, color: c.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'})}>{d.label}</div>
              {sharesOn && (
                <div style={font(theme, 'display', {
                  fontSize: 36, lineHeight: 1.05, marginTop: 4, color: on > 0.5 ? c.accent : c.textMuted,
                  fontVariantNumeric: 'tabular-nums', opacity: shareIn, height: 38 * shareIn, overflow: 'hidden',
                })}>{pct}%</div>
              )}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <HubSpokes
      theme={theme}
      title="Where the revenue comes from"
      center={{name: 'Your brand', role: '$2.4M a year', icon: 'store'}}
      nodes={[
        {label: 'Marketplace', icon: 'cart', share: 64},
        {label: 'Own site', icon: 'globe', share: 12},
        {label: 'Wholesale', icon: 'truck', share: 9},
        {label: 'Retail', icon: 'tag', share: 7},
        {label: 'Social shop', icon: 'heart', share: 5},
        {label: 'Subscriptions', icon: 'refresh', share: 3},
      ]}
    />
  );
}
