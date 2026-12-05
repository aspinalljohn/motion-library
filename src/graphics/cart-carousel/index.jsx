import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, ramp, easeOut, easeOutExpo, easeInOut, clamp01, lerp, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {ProductArt, ART_KINDS} from './art.jsx';

export const meta = {
  slug: 'cart-carousel',
  name: 'Cart Carousel',
  category: 'Cards & proof',
  kind: 'scene',
  purpose: 'Builds a shopping cart in front of the viewer. Product cards glide in one at a time, each one is added to the cart, the running total counts up and a free-shipping bar fills until it crosses the threshold.',
  whenToUse: 'When you talk about basket size, bundles or average order value ("add the shaker and the sachets and you are over the free-shipping line"), or walk through what a customer buys in one order.',
  avoid: 'More than five products, or totals that do not add up: the total is the sum of the prices you pass. Keep product names short.',
  durationInFrames: 210,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'title', type: 'string', default: "''", description: 'Optional heading, top-left (1 to 4 words).'},
    {name: 'items', type: '{name, price, rating?, image?, art?}[]', default: '[]', description: 'Products in the order they are added. price is a number. rating 0-5 (default 4.5). image is a src or node; without it a flat product drawing is used (art: tub | dropper | pouch | box | tube | shaker | jar).'},
    {name: 'threshold', type: 'number | null', default: '50', description: 'Free-shipping (or bonus) line on the progress bar. null hides the bar.'},
    {name: 'currency', type: 'string', default: "'$'", description: 'Prefix for prices and the total.'},
    {name: 'totalLabel', type: 'string', default: "'Cart total'", description: 'Label above the running total.'},
    {name: 'goalLabel', type: 'string', default: "'free shipping'", description: 'What the threshold unlocks; used in "Add $X for ..." and "... unlocked".'},
    {name: 'button', type: 'string', default: "'Add to cart'", description: 'Button text on each card.'},
  ],
  sources: [
    {creator: 'PolyMatter', videoId: 't9PF8V132Y4', t: '14:26', seconds: 866, note: 'Row of white product cards (image, name, stars, price, Add to cart) glides in from the right; later one card sits alone while a gold running Total ticks up as the next card stacks beside it, with an "Add $29.06 for free delivery" note that flips to "free delivery".'},
  ],
};

const DESIGN = 7;
const fitFs = (text, maxW, base, k = 0.56) => Math.min(base, maxW / (Math.max(1, String(text).length) * k));
const money = (v, cur) => `${cur}${v.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;

function Stars({theme, rating, size}) {
  const c = theme.colors;
  const pts = '12,2 14.9,8.6 22,9.2 16.6,13.9 18.2,21 12,17.3 5.8,21 7.4,13.9 2,9.2 9.1,8.6';
  return (
    <div style={{display: 'flex', gap: size * 0.12}}>
      {[0, 1, 2, 3, 4].map((i) => {
        const f = clamp01(rating - i);
        return (
          <svg key={i} width={size} height={size} viewBox="0 0 24 24">
            <defs>
              <clipPath id={`sc${i}-${Math.round(f * 100)}`}><rect x="0" y="0" width={24 * f} height="24" /></clipPath>
            </defs>
            <polygon points={pts} fill={c.line} />
            <polygon points={pts} fill={c.warning} clipPath={`url(#sc${i}-${Math.round(f * 100)})`} />
          </svg>
        );
      })}
    </div>
  );
}

function Check({color, size}) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{flex: 'none'}}>
      <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke={color} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function CartCarousel({
  theme: th = 'studio', title = '', items = [], threshold = 50, currency = '$', totalLabel = 'Cart total',
  goalLabel = 'free shipping', button = 'Add to cart',
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const S = useTimeScale(DESIGN);
  const list = items.slice(0, 5);
  const n = Math.max(1, list.length);

  // Timeline: one card every `step` seconds; each is added shortly after it lands.
  const bgIn = ramp(t, 0, S(0.3));
  const titleIn = ramp(t, S(0.1), S(0.45));
  const panelIn = ramp(t, S(0.2), S(0.5));
  const step = S(Math.min(1.1, 4 / n));
  const enterAt = (i) => S(0.35) + i * step;
  const addAt = (i) => enterAt(i) + S(0.55);
  const flyDur = S(0.42);
  const tickDur = S(0.4);
  const exit = ramp(t, dur - S(0.45), S(0.45), easeInOut);

  // Running total: each price ticks in when its chip lands.
  const prices = list.map((it) => Number(it.price) || 0);
  const total = prices.reduce((acc, p, i) => acc + p * easeOut(clamp01((t - addAt(i) - flyDur) / tickDur)), 0);
  const finalTotal = prices.reduce((a, b) => a + b, 0);
  const hasGoal = threshold != null && threshold > 0;
  const crossI = hasGoal ? prices.findIndex((_, i) => prices.slice(0, i + 1).reduce((a, b) => a + b, 0) >= threshold) : -1;
  // Exact moment the ticking total passes the threshold (inverse of easeOut).
  const crossAt = crossI >= 0 ? (() => {
    const before = prices.slice(0, crossI).reduce((a, b) => a + b, 0);
    const f = clamp01((threshold - before) / Math.max(1e-6, prices[crossI]));
    return addAt(crossI) + flyDur + (1 - Math.cbrt(1 - f)) * tickDur;
  })() : null;
  const unlocked = crossAt != null ? ramp(t, crossAt - S(0.12), S(0.3), easeInOut) : 0;

  // Layout.
  const left = 140;
  const band = 1640;
  const gap = 36;
  const cardW = Math.min(360, (band - gap * (n - 1)) / n);
  const rowW = cardW * n + gap * (n - 1);
  const rowX = left + (band - rowW) / 2;
  const cardTop = title ? 212 : 150;
  const cardH = Math.min(560, 760 - cardTop + 40);
  const drift = -t * 10;
  const panelTop = cardTop + cardH + 44;
  const panelH = 1080 - 90 - panelTop;
  const totalX = left + 52;
  const totalY = panelTop + panelH * 0.62;

  const barX = left + 620;
  const barW = band - 620 - 56;
  const scaleMax = hasGoal ? Math.max(threshold * 1.3, finalTotal * 1.05) : 1;
  const barFill = hasGoal ? clamp01(total / scaleMax) : 0;
  const markX = hasGoal ? (threshold / scaleMax) * barW : 0;
  const remaining = hasGoal ? Math.max(0, threshold - total) : 0;

  const titleFs = fitFs(title, 1500, 72, 0.52);
  const totalStr = money(total, currency);

  return (
    <AbsoluteFill style={{opacity: bgIn * (1 - exit), transform: `scale(${1 - exit * 0.03})`}}>
      <SceneBackground theme={theme} />
      {title ? (
        <div style={font(theme, 'display', {
          position: 'absolute', left, top: 92, fontSize: titleFs, color: c.text, lineHeight: 1.05, whiteSpace: 'nowrap',
          opacity: titleIn, transform: `translateY(${(1 - titleIn) * 18}px)`,
        })}>{title}</div>
      ) : null}

      {list.map((it, i) => {
        const e = easeOutExpo(clamp01((t - enterAt(i)) / S(0.75)));
        if (e <= 0) return null;
        const slotX = rowX + i * (cardW + gap) + drift;
        const x = lerp(1920 + 40, slotX, e);
        const blur = (1 - e) * 14;
        const pressed = t >= addAt(i);
        const btnScale = pressed ? 1 - 0.08 * Math.sin(Math.PI * clamp01((t - addAt(i)) / S(0.22))) : 1;
        const added = ramp(t, addAt(i), S(0.2));
        const name = it.name || '';
        const nameFs = fitFs(name, cardW - 56, 32, 0.55);
        const priceFs = Math.min(48, cardW * 0.15);
        const tint = c.tints[i % c.tints.length];
        const imgH = cardH * 0.5;
        const isCross = i === crossI;
        const glowOn = isCross ? unlocked * (1 - ramp(t, crossAt + S(0.9), S(0.5))) : 0;
        return (
          <div key={i} style={{
            position: 'absolute', left: x, top: cardTop, width: cardW, height: cardH,
            filter: blur > 0.4 ? `blur(${blur.toFixed(2)}px)` : 'none', opacity: clamp01(e * 2.5),
          }}>
            <div style={{
              position: 'absolute', inset: 0, borderRadius: theme.radius.card, background: c.surface, overflow: 'hidden',
              border: `${theme.hairline}px solid ${glowOn > 0.3 ? c.positive : c.line}`, boxShadow: theme.shadow,
            }}>
              <div style={{position: 'absolute', left: 14, right: 14, top: 14, height: imgH, borderRadius: Math.max(0, theme.radius.card - 8), background: tint, overflow: 'hidden'}}>
                <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 70% 60% at 50% 45%, rgba(255,255,255,.35), transparent 70%)'}} />
                <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                  {it.image ? <Media src={it.image} fit="contain" /> : (
                    <ProductArt kind={it.art || ART_KINDS[i % ART_KINDS.length]} color={c.text} ink={c.bg} label={name} labelFont={font(theme, 'label')} size={imgH * 0.84} />
                  )}
                </div>
              </div>
              <div style={{position: 'absolute', left: 28, right: 28, top: imgH + 38, display: 'flex', flexDirection: 'column', alignItems: 'flex-start'}}>
                <div style={font(theme, 'body', {fontSize: nameFs, fontWeight: 700, color: c.text, lineHeight: 1.15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%'})}>{name}</div>
                <div style={{marginTop: 12}}><Stars theme={theme} rating={it.rating ?? 4.5} size={24} /></div>
                <div style={font(theme, 'display', {fontSize: priceFs, color: c.text, marginTop: 14, lineHeight: 1, fontVariantNumeric: 'tabular-nums'})}>{money(Number(it.price) || 0, currency)}</div>
              </div>
              <div style={{
                position: 'absolute', left: 24, right: 24, bottom: 24, height: 62, borderRadius: theme.radius.pill,
                background: added > 0.5 ? c.surface2 : c.accent, border: `${theme.hairline}px solid ${added > 0.5 ? c.positive : c.accent}`,
                transform: `scale(${btnScale})`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
              }}>
                {added > 0.5 ? <Check color={c.positive} size={26} /> : null}
                <div style={font(theme, 'label', {fontSize: 19, color: added > 0.5 ? c.positive : c.onAccent, whiteSpace: 'nowrap'})}>{added > 0.5 ? 'Added' : button}</div>
              </div>
            </div>
          </div>
        );
      })}

      {/* Price chips fly from each card's button to the total. */}
      {list.map((it, i) => {
        const u = clamp01((t - addAt(i)) / flyDur);
        if (t < addAt(i) || u >= 1) return null;
        const k = easeInOut(u);
        const slotX = rowX + i * (cardW + gap) + drift;
        const ax = slotX + cardW / 2;
        const ay = cardTop + cardH - 56;
        const bx = totalX + 160;
        const by = totalY - 20;
        const x = lerp(ax, bx, k);
        const y = lerp(ay, by, k) - Math.sin(Math.PI * k) * 90;
        return (
          <div key={`chip${i}`} style={{
            position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${1 - 0.3 * k})`, opacity: 1 - ramp(u, 0.8, 0.2),
            padding: '10px 20px', borderRadius: theme.radius.pill, background: c.accent, whiteSpace: 'nowrap',
            ...font(theme, 'display', {fontSize: 30, color: c.onAccent, fontVariantNumeric: 'tabular-nums'}),
          }}>+{money(Number(it.price) || 0, currency)}</div>
        );
      })}

      {/* Total + threshold panel. */}
      <div style={{
        position: 'absolute', left, top: panelTop, width: band, height: panelH, opacity: panelIn,
        transform: `translateY(${(1 - panelIn) * 24}px)`, borderRadius: theme.radius.card, background: c.surface,
        border: `${theme.hairline}px solid ${c.line}`, boxShadow: theme.shadow,
      }}>
        <div style={font(theme, 'label', {position: 'absolute', left: 52, top: panelH * 0.18, fontSize: 20, color: c.textMuted, whiteSpace: 'nowrap'})}>{totalLabel}</div>
        <div style={font(theme, 'display', {
          position: 'absolute', left: 50, top: panelH * 0.36, fontSize: Math.min(86, panelH * 0.46), color: unlocked > 0.5 && theme.glow(c.accent) === 'none' ? c.positive : c.text,
          lineHeight: 1, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', textShadow: theme.glow(unlocked > 0.5 ? c.positive : c.accent),
        })}>{totalStr}</div>
        {hasGoal ? (
          <div style={{position: 'absolute', left: barX - left, top: 0, width: barW, height: panelH}}>
            <div style={{position: 'absolute', left: 0, top: panelH * 0.2, width: barW, height: 34, overflow: 'hidden'}}>
              <div style={font(theme, 'body', {position: 'absolute', left: 0, top: 0, fontSize: 28, fontWeight: 600, color: c.textMuted, whiteSpace: 'nowrap', opacity: 1 - unlocked, transform: `translateY(${-unlocked * 30}px)`})}>
                Add <span style={{color: c.text, fontVariantNumeric: 'tabular-nums'}}>{money(remaining, currency)}</span> for {goalLabel}
              </div>
              <div style={font(theme, 'body', {position: 'absolute', left: 0, top: 0, fontSize: 28, fontWeight: 700, color: c.positive, whiteSpace: 'nowrap', opacity: unlocked, transform: `translateY(${(1 - unlocked) * 30}px)`, display: 'flex', alignItems: 'center', gap: 8, textTransform: 'none'})}>
                <Check color={c.positive} size={30} />
                {goalLabel.charAt(0).toUpperCase() + goalLabel.slice(1)} unlocked
              </div>
            </div>
            <div style={{position: 'absolute', left: 0, top: panelH * 0.56, width: barW, height: 22, borderRadius: theme.radius.pill, background: c.surface2, overflow: 'hidden'}}>
              <div style={{width: `${barFill * 100}%`, height: '100%', borderRadius: theme.radius.pill, background: unlocked > 0.5 ? c.positive : c.accent, boxShadow: theme.glow(c.accent) === 'none' ? 'none' : `0 0 18px ${c.accent}`}} />
            </div>
            <div style={{position: 'absolute', left: markX - 2, top: panelH * 0.56 - 14, width: 4, height: 50, background: c.text, borderRadius: 2}} />
            <div style={font(theme, 'label', {position: 'absolute', left: markX, top: panelH * 0.56 + 44, transform: 'translateX(-50%)', fontSize: 18, color: c.textMuted, whiteSpace: 'nowrap'})}>{money(threshold, currency).replace(/\.00$/, '')}</div>
            {crossAt != null && t > crossAt ? (() => {
              const r = ramp(t, crossAt, S(0.6));
              return <div style={{position: 'absolute', left: markX, top: panelH * 0.56 + 11, width: 30 + r * 120, height: 30 + r * 120, transform: 'translate(-50%,-50%)', borderRadius: '50%', border: `3px solid ${c.positive}`, opacity: 1 - r}} />;
            })() : null}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <CartCarousel
      theme={theme}
      title="Bundle to free shipping"
      items={[
        {name: 'Daily Greens', price: 34, rating: 4.6, art: 'tub'},
        {name: 'Steel Shaker', price: 14, rating: 4.3, art: 'shaker'},
        {name: 'Travel Sachets', price: 9, rating: 4.8, art: 'pouch'},
        {name: 'Collagen Boost', price: 29, rating: 4.4, art: 'jar'},
      ]}
      threshold={50}
    />
  );
}
