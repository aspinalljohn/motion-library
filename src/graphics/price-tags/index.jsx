import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOut, easeOutExpo, easeInOut, easeIn, clamp01, lerp, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {ProductArt, ART_KINDS} from './art.jsx';

export const meta = {
  slug: 'price-tags',
  name: 'Price Tags',
  category: 'Cards & proof',
  kind: 'scene',
  purpose: 'Puts the price on the product. Two or three items stand side by side, a paper price tag swings onto each, an extra option can slide in, then the best deal lights up while the rest step back.',
  whenToUse: 'When you compare what the same thing costs in different places or plans ("on the brand site it is $48, on the marketplace $36, wholesale $19"), or line up competing products by price. Set highlight to the one you recommend.',
  avoid: 'More than four items, or prices you cannot source. Keep names to a couple of words; the tag holds one price or a short range.',
  durationInFrames: 180,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'title', type: 'string', default: "''", description: 'Optional heading, top-left (1 to 4 words).'},
    {name: 'items', type: '{name, sub?, price, image?, art?}[]', default: '[]', description: 'Items in order. price is a string ("$36", "$150-200K"). image is a src or node (a cut-out product shot works best); without it a flat product drawing is used, art picks it: tub | dropper | pouch | box | tube | shaker | jar.'},
    {name: 'lateFrom', type: 'number | null', default: 'null', description: 'Index from which items arrive in a second beat: the first ones shift aside and the rest slide in from the right. null brings everything in together.'},
    {name: 'highlight', type: 'number | null', default: 'null', description: 'Index of the item to call out at the end (tag turns accent, others dim).'},
    {name: 'badge', type: 'string', default: "'Best value'", description: 'Chip above the highlighted item (1 to 3 words). Empty hides it.'},
    {name: 'tagAngle', type: 'number', default: '34', description: 'Resting tilt of the tags in degrees after the swing settles.'},
  ],
  sources: [
    {creator: 'Wendover Productions', videoId: '2hx9r7JE6mg', t: '8:18', seconds: 498, note: 'White paper retail tags with a hole and string hang off the corner of each blueprint object, red price text; each tag drops in with a pendulum overshoot. A third object slides in later while the first two shift to make room.'},
    {creator: 'PolyMatter', videoId: 't9PF8V132Y4', t: '4:54', seconds: 294, note: 'Product pack with a big price beside it, then a product detail card slides in to compare the same item at another seller.'},
  ],
};

const DESIGN = 6;
const fitFs = (text, maxW, base, k = 0.58) => Math.min(base, maxW / (Math.max(1, String(text).length) * k));

// Damped pendulum: starts swung up by `amp` degrees, settles on `rest`.
const swing = (t, start, rest, amp = 78) => {
  if (t < start) return rest - amp;
  const s = t - start;
  return rest - amp * Math.exp(-4.2 * s) * Math.cos(2 * Math.PI * s / 0.62);
};

function Tag({theme, price, w, h, on}) {
  const c = theme.colors;
  const paper = on > 0.5 ? c.accent : c.text;
  const ink = on > 0.5 ? c.onAccent : c.bg;
  const nose = h * 0.42;
  const holeX = nose * 0.95;
  const r = theme.radius.small > 0 ? 6 : 0;
  const d = `M0 ${h / 2} L${nose} 0 L${w - r} 0 Q${w} 0 ${w} ${r} L${w} ${h - r} Q${w} ${h} ${w - r} ${h} L${nose} ${h} Z ` +
    `M${holeX + h * 0.09} ${h / 2} a${h * 0.09} ${h * 0.09} 0 1 0 ${-h * 0.18} 0 a${h * 0.09} ${h * 0.09} 0 1 0 ${h * 0.18} 0 Z`;
  const fs = fitFs(price, w - nose - h * 0.42, h * 0.5, 0.6);
  return (
    <div style={{position: 'relative', width: w, height: h}}>
      <svg width={w} height={h} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        {theme.shadow !== 'none' && <path d={d} fill="rgba(0,0,0,.28)" fillRule="evenodd" transform="translate(4 8)" />}
        <path d={d} fill={paper} fillRule="evenodd" />
        <line x1={nose + h * 0.1} y1={h * 0.16} x2={nose + h * 0.1} y2={h * 0.84} stroke={ink} strokeOpacity=".22" strokeWidth={2} strokeDasharray="4 5" />
      </svg>
      <div style={font(theme, 'display', {
        position: 'absolute', left: nose + h * 0.26, right: h * 0.16, top: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: fs, color: ink, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', lineHeight: 1,
      })}>{price}</div>
    </div>
  );
}

export default function PriceTags({
  theme: th = 'studio', title = '', items = [], lateFrom = null, highlight = null, badge = 'Best value', tagAngle = 34,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const S = useTimeScale(DESIGN);
  const list = items.slice(0, 4);
  const n = Math.max(1, list.length);
  const late = lateFrom != null && lateFrom > 0 && lateFrom < n ? lateFrom : n;

  // Timeline (design seconds, compressed for short Sequences).
  const bgIn = ramp(t, 0, S(0.3));
  const titleIn = ramp(t, S(0.1), S(0.45));
  const firstAt = S(0.25);
  const lateAt = late < n ? S(2.0) : null;
  const allInAt = lateAt != null ? lateAt + S(0.35) + (n - late) * S(0.2) + S(0.9) : firstAt + (n - 1) * S(0.18) + S(1.0);
  const hiAt = highlight != null ? Math.min(allInAt + S(0.3), dur - 1.4) : null;
  const hi = hiAt != null ? ramp(t, hiAt, S(0.45), easeInOut) : 0;
  const exit = ramp(t, dur - S(0.45), S(0.45), easeInOut);

  // Layout: columns fill a 1560px band; switching from `late` to `n` columns tweens.
  const band = 1560;
  const gap = 44;
  const colW = (k) => Math.min(600, (band - gap * (k - 1)) / k);
  const colX = (i, k) => 960 + (i - (k - 1) / 2) * (colW(k) + gap);
  const shift = lateAt != null ? ramp(t, lateAt, S(0.7), easeInOut) : 1;
  const top = title ? 232 : 150;
  const cardH = 1080 - top - 110;

  const titleFs = fitFs(title, 1500, 72, 0.52);

  return (
    <AbsoluteFill style={{opacity: bgIn * (1 - exit), transform: `scale(${1 - exit * 0.03})`}}>
      <SceneBackground theme={theme} />
      {title ? (
        <div style={font(theme, 'display', {
          position: 'absolute', left: 140, top: 92, fontSize: titleFs, color: c.text, lineHeight: 1.05, whiteSpace: 'nowrap',
          opacity: titleIn, transform: `translateY(${(1 - titleIn) * 18}px)`,
        })}>{title}</div>
      ) : null}

      {list.map((it, i) => {
        const isLate = i >= late;
        const w = isLate ? colW(n) : lerp(colW(late), colW(n), shift);
        const enterAt = isLate ? lateAt + S(0.1) + (i - late) * S(0.2) : firstAt + i * S(0.18);
        const slide = isLate ? easeOutExpo(clamp01((t - enterAt) / S(0.75))) : 1;
        const rise = isLate ? 1 : ramp(t, enterAt, S(0.55), easeOut);
        const cx = isLate ? lerp(1920 + w, colX(i, n), slide) : lerp(colX(i, late), colX(i, n), shift);
        const vx = isLate ? (1 - slide) * 60 : 0;
        const appear = isLate ? clamp01(slide * 3) : rise;

        const isHi = highlight === i;
        const dim = highlight != null && !isHi ? hi : 0;
        const lift = isHi ? hi : 0;

        const artH = Math.min(470, w * 0.8, cardH * 0.6);
        const tagW = Math.min(250, w * 0.5);
        const tagH = tagW * 0.42;
        const str = tagH * 0.42;
        const tagAt = enterAt + S(isLate ? 0.35 : 0.3);
        const tagIn = t >= tagAt ? 1 : 0;
        const ang = swing(t, tagAt, tagAngle);
        const tagPop = springAt(t, tagAt, {damping: 12, stiffness: 220, fps});
        const tagScale = (0.6 + 0.4 * clamp01(tagPop)) * (1 + 0.12 * lift);

        const name = it.name || '';
        const nameFs = fitFs(name, w - 70, 46, 0.56);
        const subFs = fitFs(it.sub || '', w - 70, 20, 0.72);
        const tint = c.tints[i % c.tints.length];
        const artTop = top + cardH * 0.1;
        const artW = artH * (200 / 260);
        // Tag hangs from the product's top-right shoulder.
        const pivot = {x: w / 2 + artW * 0.3, y: artTop + artH * 0.1 - top};

        return (
          <div key={i} style={{
            position: 'absolute', left: cx - w / 2, top, width: w, height: cardH,
            opacity: appear * (1 - dim * 0.55),
            transform: `translateY(${(1 - rise) * 40 - lift * 14}px) scale(${1 - dim * 0.04 + lift * 0.02})`,
            filter: vx > 2 ? `blur(${Math.min(10, vx / 8)}px)` : dim > 0 ? `saturate(${1 - dim * 0.6})` : 'none',
          }}>
            <div style={{
              position: 'absolute', inset: 0, borderRadius: theme.radius.card, background: c.surface,
              border: `${theme.hairline * (isHi ? 1 + lift : 1)}px solid ${isHi && lift > 0.5 ? c.accent : c.line}`,
              boxShadow: theme.shadow,
            }} />
            {/* Soft floor glow under the product. */}
            <div style={{
              position: 'absolute', left: '50%', top: artTop - top + artH * 0.96, width: artW * 1.5, height: artH * 0.12,
              transform: 'translate(-50%,-50%)', borderRadius: '50%', background: 'rgba(0,0,0,.35)', filter: 'blur(10px)',
            }} />
            <div style={{position: 'absolute', left: (w - artW) / 2, top: artTop - top, width: artW, height: artH}}>
              {it.image ? <Media src={it.image} fit="contain" /> : (
                <ProductArt kind={it.art || ART_KINDS[i % ART_KINDS.length]} color={tint} ink={c.bg} label={name} labelFont={font(theme, 'label')} size={artH} />
              )}
            </div>
            <div style={{position: 'absolute', left: 30, right: 30, bottom: cardH * 0.08, textAlign: 'center'}}>
              <div style={font(theme, 'display', {fontSize: nameFs, color: c.text, lineHeight: 1.1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'})}>{name}</div>
              {it.sub ? (
                <div style={font(theme, 'label', {fontSize: subFs, color: c.textMuted, marginTop: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'})}>{it.sub}</div>
              ) : null}
            </div>
            {isHi && badge ? (
              <div style={{
                position: 'absolute', left: '50%', top: -34, transform: `translateX(-50%) translateY(${(1 - lift) * 14}px) scale(${0.85 + 0.15 * lift})`,
                opacity: lift, padding: '12px 24px', borderRadius: theme.radius.pill, background: c.accent, whiteSpace: 'nowrap',
                ...font(theme, 'label', {fontSize: 24, color: c.onAccent}),
              }}>{badge}</div>
            ) : null}
            {/* Tag: rotates around its hole, which sits on the pivot. */}
            {tagIn ? (
              <div style={{
                position: 'absolute', left: pivot.x, top: pivot.y, width: 0, height: 0,
                transform: `rotate(${ang}deg) scale(${tagScale})`, transformOrigin: '0 0',
              }}>
                <svg width={str + 4} height={8} style={{position: 'absolute', left: 0, top: -4, overflow: 'visible'}}>
                  <path d={`M0 4 Q${str * 0.5} ${4 + str * 0.18} ${str} 4`} fill="none" stroke={isHi && hi > 0.5 ? c.accent : c.text} strokeWidth={3} strokeLinecap="round" />
                </svg>
                <div style={{position: 'absolute', left: str - tagH * 0.42 * 0.95, top: -tagH / 2}}>
                  <Tag theme={theme} price={it.price || ''} w={tagW} h={tagH} on={isHi ? hi : 0} />
                </div>
              </div>
            ) : null}
            {/* String knot on the product. */}
            {tagIn ? (
              <div style={{position: 'absolute', left: pivot.x - 6, top: pivot.y - 6, width: 12, height: 12, borderRadius: 6, background: isHi && hi > 0.5 ? c.accent : c.text, boxShadow: `0 0 0 3px ${c.bg}`}} />
            ) : null}
          </div>
        );
      })}
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <PriceTags
      theme={theme}
      title="Same greens, three prices"
      items={[
        {name: 'Kova Greens', sub: 'Brand site', price: '$59', art: 'tub'},
        {name: 'Verda Blend', sub: 'Marketplace', price: '$44', art: 'pouch'},
        {name: 'Rootwell', sub: 'Private label', price: '$29', art: 'jar'},
      ]}
      lateFrom={2}
      highlight={2}
    />
  );
}
