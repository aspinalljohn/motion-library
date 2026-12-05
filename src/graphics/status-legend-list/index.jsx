import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, useTimeScale, ramp, springAt, easeOut, easeInOut, easeIn, lerp} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';

export const meta = {
  slug: 'status-legend-list',
  name: 'Status Legend List',
  category: 'Data',
  kind: 'scene',
  purpose: 'Teaches a three-colour rating first (a traffic light whose lamps switch on one by one with their meaning), then shrinks it into a key and applies it: list cards fill in row by row, each item getting its status dot.',
  whenToUse: 'When you explain a rating system and then show it applied: an audit, a "red / amber / green" review of tasks, tools or listings, a health check. Set focus to pull one status forward when you say "the reds are what we fix first".',
  avoid: 'More than 3 cards or about 8 rows per card. Statuses that need numbers (use a chart). Skipping the teach step when the colours are not obvious (keep intro on).',
  durationInFrames: 240,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'title', type: 'string', default: "''", description: 'Heading top-left.'},
    {name: 'legend', type: '{id: string, label: string, color?: string}[]', default: 'Red / Amber / Green', description: 'The rating, worst first. Colours default to the skin: negative, a warm tint, positive.'},
    {name: 'lists', type: '{title: string, rows: {text: string, status: string | number}[]}[]', default: '[]', description: '1-3 cards. status is a legend id or index.'},
    {name: 'intro', type: 'boolean', default: 'true', description: 'Play the traffic-light teach before the lists. false opens straight on the key and cards.'},
    {name: 'focus', type: 'string | number | null', default: 'null', description: 'After the rows land, dim every row except this status.'},
    {name: 'rowGap', type: 'number', default: '0.24', description: 'Seconds between rows (all cards fill in parallel).'},
  ],
  sources: [{creator: 'Ali Abdaal', videoId: 'Y0-xv7bNVvU', t: '4:28', seconds: 268, note: 'Traffic-light capsule, lamps glow on one by one with Red / Amber / Green sliding in; then two white list cards (Life, Work) reveal rows top to bottom with a dot pop at the right edge. Continues at 4:34.'}],
};

// --- Status colours from the skin -------------------------------------------
// Red = negative, green = positive. Themes carry no amber token, so amber is
// picked from the skin's own tints/accents: the saturated colour closest to an
// amber hue that is clearly distinct from red and green. A theme `warning`
// colour, if one is added, wins.
const hsl = (hex) => {
  const m = /^#([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return null;
  const v = parseInt(m[1], 16);
  const r = (v >> 16) / 255, g = ((v >> 8) & 255) / 255, b = (v & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (d === 0) return {h: 0, s: 0, l};
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return {h: (h * 60 + 360) % 360, s, l};
};
const hueDist = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };
function statusColors(c) {
  if (c.warning) return [c.negative, c.warning, c.positive];
  const avoid = [hsl(c.negative), hsl(c.positive)].filter((v) => v && v.s > 0.3);
  const picks = [...(c.tints || []), c.accent, c.accent2]
    .map((x) => ({x, v: hsl(x)}))
    .filter((o) => o.v && o.v.s > 0.35 && avoid.every((a) => hueDist(a.h, o.v.h) > 30))
    .sort((a, b) => hueDist(a.v.h, 42) - hueDist(b.v.h, 42));
  return [c.negative, picks.length ? picks[0].x : c.text, c.positive];
}

const DEFAULT_LEGEND = [{id: 'red', label: 'Red'}, {id: 'amber', label: 'Amber'}, {id: 'green', label: 'Green'}];

export default function StatusLegendList({
  theme: th = 'studio', title = '', legend = DEFAULT_LEGEND, lists = [], intro = true, focus = null, rowGap = 0.24,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const s = useTimeScale(8);
  const glowy = theme.glow(c.accent) !== 'none';
  const halo = theme.shadow !== 'none';
  const round = theme.radius.pill > 10;
  const palette = statusColors(c);
  const keys = (legend && legend.length ? legend : DEFAULT_LEGEND).slice(0, 4);
  const colorOf = (i) => keys[i]?.color || palette[Math.min(i, palette.length - 1)];
  const statusIndex = (st) => (typeof st === 'number' ? st : Math.max(0, keys.findIndex((k) => k.id === st)));
  const focusI = focus == null ? -1 : statusIndex(focus);
  const cards = lists.slice(0, 3);
  const maxRows = Math.max(1, ...cards.map((l) => (l.rows || []).length));

  // Timeline (design seconds).
  const bgIn = ramp(t, 0, s(0.35));
  const titleIn = ramp(t, s(0.1), s(0.45));
  const capIn = intro ? ramp(t, s(0.15), s(0.45)) : 0;
  const lampAt = (i) => s(0.7 + i * 0.45);
  const morphAt = s(2.6);
  const cardsAt = intro ? s(3.0) : s(0.35);
  const rowAt = (r) => cardsAt + s(0.4) + r * s(rowGap);
  const focusAt = rowAt(maxRows - 1) + s(0.7);
  const focusK = focusI >= 0 ? ramp(t, focusAt, s(0.4), easeInOut) : 0;
  const exit = ramp(t, dur - 0.5, 0.45, easeIn);

  // Big legend geometry (teach step), centred.
  const D = 130, lampGap = 34, pad = 30;
  const capW = D + pad * 2, capH = keys.length * D + (keys.length - 1) * lampGap + pad * 2;
  const capX = 590, capY = 540 - capH / 2;
  const lampC = (i) => ({x: capX + capW / 2, y: capY + pad + D / 2 + i * (D + lampGap)});
  const bigLabelX = capX + capW + 64;

  // Key geometry (after the morph): one row under the title.
  const keyY = title ? 212 : 120;
  const keyFs = 28, keyD = 24;
  let kx = 160;
  const keyPos = keys.map((k) => {
    const p = {x: kx, y: keyY};
    kx += keyD + 14 + Math.min(320, k.label.length * keyFs * 0.58) + 52;
    return p;
  });

  // Cards.
  const top = keyY + 64, bottom = 1000, areaL = 160, areaR = 1400;
  const nc = Math.max(1, cards.length);
  const cardGap = 36;
  const cardW = Math.min(600, (areaR - areaL - cardGap * (nc - 1)) / nc);
  const headH = 76;
  const rowH = Math.min(86, (bottom - top - headH - 20) / maxRows);
  const rowFs = Math.min(36, rowH * 0.46);
  const cardH = headH + maxRows * rowH + 20;

  const lampStyle = (color, lit, size) => ({
    width: size, height: size, borderRadius: round ? '50%' : 2,
    background: lit > 0 ? color : c.surface2,
    opacity: lit > 0 ? 0.35 + 0.65 * lit : 1,
    boxShadow: lit > 0.5 && halo ? `0 0 ${size * 0.35}px ${color}${glowy ? `, 0 0 ${size * 0.7}px ${color}` : ''}` : 'none',
  });

  return (
    <AbsoluteFill style={{opacity: bgIn * (1 - exit), filter: exit > 0 ? `blur(${exit * 8}px)` : 'none'}}>
      <SceneBackground theme={theme} />

      {title && (
        <div style={font(theme, 'display', {
          position: 'absolute', left: 160, top: 86, maxWidth: 1500, fontSize: 64, lineHeight: 1.05, color: c.text,
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          opacity: titleIn, transform: `translateY(${(1 - titleIn) * 16}px)`,
        })}>{title}</div>
      )}

      {/* Traffic-light capsule (teach step) */}
      {intro && (() => {
        const m = ramp(t, morphAt, s(0.5), easeInOut);
        return (
          <div style={{
            position: 'absolute', left: capX, top: capY, width: capW, height: capH,
            borderRadius: round ? capW / 2 : theme.radius.pill, background: c.bg, border: `${theme.hairline * 2}px solid ${c.line}`,
            boxShadow: theme.shadow, opacity: capIn * (1 - m), transform: `scale(${(0.92 + 0.08 * capIn) * (1 - m * 0.25)})`,
          }} />
        );
      })()}

      {/* Lamps + labels: big in the capsule, then each flies into the key row */}
      {keys.map((k, i) => {
        const col = colorOf(i);
        const lit = intro ? ramp(t, lampAt(i), s(0.3)) : 1;
        const labIn = intro ? ramp(t, lampAt(i) + s(0.08), s(0.4)) : ramp(t, s(0.2 + i * 0.08), s(0.35));
        const m = intro ? ramp(t, morphAt + i * s(0.07), s(0.6), easeInOut) : 1;
        const big = lampC(i);
        const kp = keyPos[i];
        const size = lerp(D, keyD, m);
        const cx = lerp(big.x, kp.x + keyD / 2, m);
        const cy = lerp(big.y, kp.y, m);
        const lx = lerp(bigLabelX, kp.x + keyD + 14, m);
        const lfs = lerp(92, keyFs, m);
        const isFocus = focusI === i;
        const dimKey = focusI >= 0 && !isFocus ? focusK * 0.55 : 0;
        const vis = intro ? Math.max(capIn, m) : labIn;
        return (
          <React.Fragment key={i}>
            <div style={{position: 'absolute', left: cx, top: cy, transform: 'translate(-50%,-50%)', opacity: vis * (1 - dimKey)}}>
              <div style={lampStyle(col, lit, size * (isFocus ? 1 + focusK * 0.3 : 1))} />
            </div>
            <div style={font(theme, 'display', {
              position: 'absolute', left: lx, top: cy, transform: `translate(${(1 - labIn) * -28}px, -50%)`,
              fontSize: lfs, lineHeight: 1.1, color: c.text, whiteSpace: 'nowrap',
              maxWidth: lerp(620, 320, m), overflow: 'hidden', textOverflow: 'ellipsis',
              opacity: labIn * (1 - dimKey),
            })}>{k.label}</div>
          </React.Fragment>
        );
      })}

      {/* List cards */}
      {cards.map((list, ci) => {
        const k = ramp(t, cardsAt + ci * s(0.1), s(0.45));
        const x = areaL + ci * (cardW + cardGap);
        return (
          <div key={ci} style={{
            position: 'absolute', left: x, top: top, width: cardW, height: cardH, opacity: k,
            transform: `translateY(${(1 - k) * 28}px)`, borderRadius: theme.radius.card, overflow: 'hidden',
            background: c.surface, border: `${theme.hairline}px solid ${c.line}`, boxShadow: theme.shadow,
          }}>
            <div style={font(theme, 'label', {position: 'absolute', left: 32, top: 26, fontSize: 22, color: c.textMuted, maxWidth: cardW - 64, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'})}>{list.title}</div>
            {(list.rows || []).map((row, r) => {
              const rk = ramp(t, rowAt(r), s(0.3));
              const dot = springAt(t, rowAt(r) + s(0.14), {damping: 11, stiffness: 240, fps});
              const si = statusIndex(row.status);
              const col = colorOf(si);
              const dim = focusI >= 0 && si !== focusI ? focusK * 0.62 : 0;
              const y = headH + r * rowH;
              return (
                <div key={r} style={{position: 'absolute', left: 32, right: 32, top: y, height: rowH, opacity: rk * (1 - dim), transform: `translateY(${(1 - rk) * 12}px)`, display: 'flex', alignItems: 'center', gap: 20}}>
                  {r > 0 && <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: theme.hairline, background: c.line}} />}
                  <div style={font(theme, 'body', {flex: 1, minWidth: 0, fontSize: rowFs, fontWeight: 700, color: c.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'})}>{row.text}</div>
                  <div style={{transform: `scale(${Math.max(0, dot)})`, flexShrink: 0}}>
                    <div style={lampStyle(col, 1, 24)} />
                  </div>
                </div>
              );
            })}
          </div>
        );
      })}
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <StatusLegendList
      theme={theme}
      title="Automation audit"
      legend={[{id: 'manual', label: 'Manual'}, {id: 'partly', label: 'Partly'}, {id: 'auto', label: 'Automated'}]}
      lists={[
        {title: 'Operations', rows: [
          {text: 'Invoice chasing', status: 'auto'},
          {text: 'Weekly reporting', status: 'partly'},
          {text: 'Client onboarding', status: 'manual'},
          {text: 'Inbox triage', status: 'auto'},
          {text: 'Meeting notes to CRM', status: 'partly'},
          {text: 'Lead research', status: 'manual'},
        ]},
        {title: 'Content', rows: [
          {text: 'Video edits', status: 'auto'},
          {text: 'Thumbnails', status: 'partly'},
          {text: 'Newsletter', status: 'auto'},
          {text: 'Social clips', status: 'manual'},
          {text: 'Show notes', status: 'auto'},
          {text: 'Blog drafts', status: 'partly'},
        ]},
      ]}
      focus="manual"
    />
  );
}
