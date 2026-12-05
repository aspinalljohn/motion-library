import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOut, easeOutExpo, easeInOut, easeIn, clamp01, lerp, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';

export const meta = {
  slug: 'framework-stack',
  name: 'Framework Stack',
  category: 'Cards & proof',
  kind: 'scene',
  purpose: 'Lays out the parts of a framework as stacked cards (icon, title, one-line explanation). One card lights up at a time and its explanation types in while the others dim, so the viewer sees the whole model and where you are in it.',
  whenToUse: 'When you walk through a named method or workflow step by step ("there are three parts: input, agent, review"). Leave activeIndex unset to step through every card across the clip, or set it to re-show the stack with one part active as you reach it.',
  avoid: 'More than five parts, or explanations longer than one short line (they clamp). For a plain numbered agenda use chapter-list-tracker.',
  durationInFrames: 240,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'title', type: 'string', default: "''", description: 'Heading above the stack (1 to 4 words).'},
    {name: 'items', type: 'Array<{title, subtitle, icon, tone}>', default: '[]', description: "3 to 5 parts. title 1-2 words, subtitle one line (types in when active). icon: flag, route, list, target, bolt, bot, inbox, check, chart, users, gear, shield, clock, x. tone: 'negative' marks an anti-pattern card."},
    {name: 'activeIndex', type: 'number | null', default: 'null', description: 'null: step through every card in turn. A number: that card is active for the whole clip; earlier cards show their subtitle, later ones only the title.'},
    {name: 'showCounter', type: 'boolean', default: 'true', description: 'Big step counter (02 / 04) with progress ticks on the right.'},
  ],
  sources: [
    {creator: 'Ali Abdaal', videoId: 'Y0-xv7bNVvU', t: '14:34', seconds: 874, note: 'Three stacked white cards with tinted icon tiles, serif titles with an accent first letter; the active card turns peach while its subtitle types in word by word, then the highlight moves to the next card. A later variant adds a red anti-goal card.'},
  ],
};

const ICONS = {
  flag: 'M6 21V4M6 4h11l-2 4 2 4H6',
  route: 'M6 19a2 2 0 1 0 0-.01M18 7a2 2 0 1 0 0-.01M6 17c0-6 12-2 12-8',
  list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01',
  bolt: 'M13 3L5 14h6l-1 7 8-11h-6z',
  bot: 'M5 9h14v10H5zM12 5v4M9 14h.01M15 14h.01M12 3h.01M2 13v3M22 13v3',
  inbox: 'M3 13l3-8h12l3 8v6H3zM3 13h5l1 3h6l1-3h5',
  check: 'M5 12.5l4.5 4.5L19 7',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-6 7-6s7 2 7 6M17 3.5a4 4 0 0 1 0 7.5M22 21c0-3-1.5-5-4-5.7',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  x: 'M6 6l12 12M18 6L6 18',
};
const ICON_ORDER = ['flag', 'route', 'list', 'target', 'bolt'];

function Icon({name, size, color}) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{display: 'block'}}>
      <path d={ICONS[name] || ICONS.check} fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function FrameworkStack({theme: th = 'studio', title = '', items = [], activeIndex = null, showCounter = true}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const ts = useTimeScale(8);
  const {width: W, height: H} = useVideoConfig();
  const u = Math.min(W / 1920, H / 1080);
  const list = (items || []).filter(Boolean).slice(0, 5);
  const n = Math.max(1, list.length);
  const tints = c.tints && c.tints.length ? c.tints : [c.surface2];
  const fixed = activeIndex != null;

  // Timeline: build, then the highlight walks the stack.
  const titleIn = ramp(t, ts(0.05), ts(0.5), easeOutExpo);
  const buildAt = ts(0.2);
  const firstAt = ts(0.9);
  const outDur = Math.min(0.5, dur * 0.12);
  const end = dur - outDur - 0.25;
  const step = fixed ? 0 : Math.max(0.6, (end - firstAt) / n);
  const startOf = (i) => (fixed ? (i === activeIndex ? firstAt : i < activeIndex ? -99 : 1e9) : firstAt + i * step);
  const endOf = (i) => (fixed ? (i === activeIndex ? 1e9 : i < activeIndex ? -98 : 1e9) : i === n - 1 ? 1e9 : firstAt + (i + 1) * step);
  const typeDur = fixed ? Math.max(0.8, (end - firstAt) * 0.6) : step * 0.62;
  const current = fixed ? activeIndex : Math.max(0, Math.min(n - 1, Math.floor((t - firstAt) / step)));
  const out = ramp(t, dur - outDur, outDur, easeIn);

  // Layout.
  const left = 160;
  const top = title ? 270 : 170;
  const avail = 1000 - top;
  const gap = n > 4 ? 18 : 24;
  const cardH = Math.min(176, (avail - gap * (n - 1)) / n);
  const cardW = 1230;
  const tile = cardH * 0.56;
  const tfs = Math.min(62, cardH * 0.37);
  const sfs = Math.min(38, cardH * 0.22);

  return (
    <AbsoluteFill style={{backgroundColor: c.bg, overflow: 'hidden'}}>
      <SceneBackground theme={theme} />
      <AbsoluteFill style={{opacity: 1 - out, transform: `scale(${1 - out * 0.02})`}}>
        <div style={{position: 'absolute', left: (W - 1920 * u) / 2, top: (H - 1080 * u) / 2, width: 1920, height: 1080, transform: `scale(${u})`, transformOrigin: '0 0'}}>
          {title && (
            <div style={font(theme, 'display', {
              position: 'absolute', left, top: 120, width: cardW, fontSize: 84, lineHeight: 1.05, color: c.text,
              opacity: titleIn, transform: `translateY(${(1 - titleIn) * 20}px)`,
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', paddingBottom: 8,
            })}>{title}</div>
          )}

          {list.map((item, i) => {
            const appear = springAt(t, buildAt + i * ts(0.1), {damping: 18, stiffness: 140, fps});
            const s0 = startOf(i);
            const e0 = endOf(i);
            const on = Math.min(ramp(t, s0, 0.28, easeOut), 1 - ramp(t, e0, 0.28, easeInOut));
            const reached = t >= s0;
            const bad = item.tone === 'negative';
            const tint = tints[i % tints.length];
            const words = (item.subtitle || '').split(/\s+/).filter(Boolean);
            const shown = reached ? Math.ceil(words.length * clamp01((t - s0 - 0.15) / typeDur)) : 0;
            const pop = springAt(t, s0, {damping: 12, stiffness: 190, fps});
            const scale = 1 + (on > 0 ? Math.max(0, pop - 1) * 0.25 + on * 0.015 : 0);
            const dim = fixed || t >= firstAt ? lerp(0.5, 1, on) : 1;
            const ink = on > 0.5 && !bad ? c.bg : c.text;
            const iconBg = bad ? c.negative : tint;
            return (
              <div key={i} style={{
                position: 'absolute', left, top: top + i * (cardH + gap), width: cardW, height: cardH,
                opacity: clamp01(appear * 1.5) * dim, transform: `translateY(${(1 - clamp01(appear)) * 40}px) scale(${scale})`, transformOrigin: 'left center',
                borderRadius: theme.radius.card, overflow: 'hidden', boxSizing: 'border-box',
                background: c.surface, border: `${on > 0.5 && bad ? 2 : theme.hairline}px solid ${bad ? c.negative : c.line}`,
                boxShadow: on > 0.3 ? theme.shadow : 'none',
                display: 'flex', alignItems: 'center', gap: cardH * 0.2, padding: `0 ${cardH * 0.22}px`,
              }}>
                {!bad && <div style={{position: 'absolute', inset: 0, background: tint, opacity: on}} />}
                <div style={{
                  position: 'relative', width: tile, height: tile, flex: 'none', borderRadius: theme.radius.small,
                  background: on > 0.5 && !bad ? c.bg : iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Icon name={item.icon || (bad ? 'x' : ICON_ORDER[i % ICON_ORDER.length])} size={tile * 0.54} color={on > 0.5 && !bad ? tint : c.bg} />
                </div>
                <div style={{position: 'relative', minWidth: 0, flex: 1}}>
                  <div style={font(theme, 'display', {fontSize: tfs, lineHeight: 1.08, color: bad ? c.negative : ink, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', paddingBottom: 2})}>
                    <span style={{color: bad ? c.negative : on > 0.5 ? c.bg : c.accent}}>{(item.title || '').slice(0, 1)}</span>{(item.title || '').slice(1)}
                  </div>
                  <div style={font(theme, 'body', {
                    fontSize: sfs, lineHeight: 1.25, marginTop: cardH * 0.04, height: sfs * 1.25,
                    color: bad ? c.negative : on > 0.5 ? c.bg : c.textMuted, opacity: bad ? 0.85 : 1,
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                  })}>
                    {words.map((w, k) => (
                      <span key={k} style={{opacity: k < shown ? 1 : 0}}>{w}{k < words.length - 1 ? ' ' : ''}</span>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}

          {showCounter && list.length > 1 && (() => {
            const k = ramp(t, firstAt - 0.1, ts(0.4), easeOutExpo);
            const x = left + cardW + 90;
            return (
              <div style={{position: 'absolute', left: x, top, width: 1920 - x - 110, opacity: k}}>
                <div style={{position: 'relative', height: 230, overflow: 'hidden'}}>
                  {list.map((_, i) => {
                    const a = ramp(t, startOf(i), 0.35, easeOutExpo);
                    const b = i === current ? 0 : ramp(t, endOf(i), 0.35, easeInOut);
                    const vis = i === current || (t >= startOf(i) && t < endOf(i) + 0.35);
                    if (!vis) return null;
                    return (
                      <div key={i} style={font(theme, 'display', {
                        position: 'absolute', left: 0, top: 0, fontSize: 210, lineHeight: 1.05, color: c.text,
                        opacity: a * (1 - b), transform: `translateY(${(1 - a) * 80 - b * 80}px)`,
                      })}>{String(i + 1).padStart(2, '0')}</div>
                    );
                  })}
                </div>
                <div style={font(theme, 'label', {fontSize: 26, color: c.textMuted, marginTop: 6})}>of {String(n).padStart(2, '0')}</div>
                <div style={{display: 'flex', gap: 10, marginTop: 30}}>
                  {list.map((_, i) => {
                    const p = fixed ? (i <= activeIndex ? 1 : 0) : ramp(t, startOf(i), 0.35, easeOut);
                    return (
                      <div key={i} style={{flex: 1, height: 8, borderRadius: theme.radius.pill, background: c.line, overflow: 'hidden'}}>
                        <div style={{width: `${p * 100}%`, height: '100%', background: i === current ? c.accent : c.textMuted}} />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <FrameworkStack
      theme={theme}
      title="The inbox agent loop"
      items={[
        {title: 'Input', subtitle: 'Every customer email lands in one queue', icon: 'inbox'},
        {title: 'Agent', subtitle: 'Drafts the reply and tags the intent', icon: 'bot'},
        {title: 'Review', subtitle: 'A human approves it in one click', icon: 'check'},
        {title: 'Log', subtitle: 'Each run is saved for the weekly report', icon: 'chart'},
      ]}
    />
  );
}
