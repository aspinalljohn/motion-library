import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOutExpo, easeIn, lerp, clamp01, stagger, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';

export const meta = {
  slug: 'serp-grid-spotlight',
  name: 'SERP Grid Spotlight',
  category: 'Cards & proof',
  kind: 'scene',
  purpose: 'Displays a 2×3 product search-result grid, then dims and recedes the five competitors while scaling the winning listing forward with an accent border, badge, and metric pill.',
  whenToUse: 'When explaining why one listing wins clicks on a crowded search page ("out of six results, this is the only one that pulls the eye").',
  avoid: 'Real competitor brand names or dense paragraphs inside tiles. Keep each tile to a short product name, rating, and price.',
  durationInFrames: 150,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'heading', type: 'string', default: "'Search results'", description: 'Short top-left heading (1–3 words).'},
    {name: 'queryTag', type: 'string', default: "'insulated travel mug'", description: 'Optional search query pill shown beside the heading.'},
    {name: 'items', type: 'Array<{title, price, rating, reviews}>', default: '6 sample products', description: 'Up to 6 product tiles in the 2×3 grid.'},
    {name: 'winnerIndex', type: 'number', default: '1', description: 'Zero-based index (0..5) of the tile to spotlight.'},
    {name: 'winnerBadge', type: 'string', default: "'Top Pick'", description: 'Top badge pill popped onto the winning tile.'},
    {name: 'winnerMetric', type: 'string', default: "'+42% CTR'", description: 'Metric pill popped onto the winning tile.'},
  ],
  sources: [
    {creator: 'Motion Library', videoId: 'round3-screen-demo', t: '0:00', seconds: 0, note: '2x3 product search-result grid where 6 cards settle in, then 5 competitor tiles dim and recede while the winning tile scales forward with an accent border, top badge, and metric pill.'},
  ],
};

const DEFAULT_ITEMS = [
  {title: 'Classic Steel Tumbler 20oz', price: '$24.99', rating: '4.3', reviews: '812'},
  {title: 'AeroLock Vacuum Mug 24oz', price: '$29.00', rating: '4.9', reviews: '2,410'},
  {title: 'Daily Commute Cup 16oz', price: '$19.50', rating: '4.2', reviews: '540'},
  {title: 'Trail Thermal Flask 22oz', price: '$32.00', rating: '4.5', reviews: '930'},
  {title: 'Minimal Ceramic Travel Cup', price: '$27.00', rating: '4.4', reviews: '418'},
  {title: 'Double-Wall Brew Tumbler', price: '$22.99', rating: '4.1', reviews: '675'},
];

function ProductGlyph({index, color}) {
  const p = {fill: 'none', stroke: color, strokeWidth: 3.2, strokeLinecap: 'round', strokeLinejoin: 'round'};
  const shapes = [
    <><rect x="34" y="22" width="32" height="58" rx="6" {...p} /><path d="M38 22v-6h24v6M34 38h32" {...p} /></>,
    <><rect x="30" y="20" width="34" height="60" rx="8" {...p} /><path d="M64 32h10a8 8 0 0 1 0 16H64M35 20v-6h24v6" {...p} /></>,
    <><path d="M34 24h32l-4 54H38z" {...p} /><path d="M30 24h40" {...p} /></>,
    <><rect x="36" y="18" width="28" height="64" rx="12" {...p} /><path d="M42 18v-5h16v5M36 44h28" {...p} /></>,
    <><rect x="32" y="28" width="36" height="50" rx="10" {...p} /><path d="M38 28c0-6 24-6 24 0" {...p} /></>,
    <><path d="M32 22h36l-3 56H35z" {...p} /><path d="M34 40h32M40 22v-6h20v6" {...p} /></>,
  ];
  return (
    <svg width={88} height={88} viewBox="0 0 100 100" style={{display: 'block'}}>
      {shapes[index % shapes.length]}
    </svg>
  );
}

function StarRow({rating, reviews, color, muted, theme}) {
  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 6}}>
      <svg width={18} height={18} viewBox="0 0 24 24" style={{display: 'block', flex: 'none'}}>
        <polygon points="12,2 15.1,8.3 22,9.3 17,14.1 18.2,21 12,17.7 5.8,21 7,14.1 2,9.3 8.9,8.3" fill={color} />
      </svg>
      <span style={font(theme, 'body', {fontSize: 21, fontWeight: 700, color})}>{rating}</span>
      <span style={font(theme, 'body', {fontSize: 19, color: muted})}>({reviews})</span>
    </div>
  );
}

export default function SerpGridSpotlight({
  theme: th = 'studio',
  heading = 'Search results',
  queryTag = 'insulated travel mug',
  items = DEFAULT_ITEMS,
  winnerIndex = 1,
  winnerBadge = 'Top Pick',
  winnerMetric = '+42% CTR',
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const ts = useTimeScale(5);
  const {width: W, height: H} = useVideoConfig();
  const u = Math.min(W / 1920, H / 1080);
  const flat = theme.shadow === 'none';
  const tints = c.tints && c.tints.length ? c.tints : [c.surface2];

  const list = (items && items.length ? items : DEFAULT_ITEMS).slice(0, 6);
  const winIdx = Math.max(0, Math.min(list.length - 1, winnerIndex));

  // Timeline (designDur = 5s).
  const headIn = ramp(t, ts(0.05), ts(0.4), easeOutExpo);
  const focus = ramp(t, ts(1.45), ts(0.75), easeOutExpo);
  const badgeIn = springAt(t, ts(1.75), {damping: 15, stiffness: 180, fps});
  const out = ramp(t, dur - 0.42, 0.42, easeIn);

  // Grid geometry in 1920x1080.
  const gridX = 160;
  const gridY = 186;
  const cols = 3;
  const gapX = 34;
  const gapY = 32;
  const cardW = (1600 - gapX * 2) / 3;
  const cardH = 382;

  return (
    <AbsoluteFill style={{backgroundColor: c.bg, overflow: 'hidden'}}>
      <SceneBackground theme={theme} />
      <AbsoluteFill style={{opacity: 1 - out, transform: `translateY(${out * 18 * u}px)`}}>
        <div style={{
          position: 'absolute',
          left: (W - 1920 * u) / 2,
          top: (H - 1080 * u) / 2,
          width: 1920,
          height: 1080,
          transform: `scale(${u})`,
          transformOrigin: '0 0',
        }}>
          {/* Header row */}
          <div style={{
            position: 'absolute',
            left: gridX,
            top: 84,
            width: 1600,
            display: 'flex',
            alignItems: 'center',
            gap: 24,
            opacity: headIn,
            transform: `translateY(${(1 - headIn) * 16}px)`,
          }}>
            <div style={font(theme, 'display', {fontSize: 54, lineHeight: 1, color: c.text, whiteSpace: 'nowrap'})}>
              {heading}
            </div>
            {queryTag && (
              <div style={{
                padding: '10px 22px',
                borderRadius: theme.radius.pill,
                backgroundColor: c.surface,
                border: `${theme.hairline}px solid ${c.line}`,
                ...font(theme, 'body', {fontSize: 24, color: c.textMuted, whiteSpace: 'nowrap'}),
              }}>
                “{queryTag}”
              </div>
            )}
          </div>

          {/* 2x3 product grid */}
          {list.map((item, i) => {
            const col = i % cols;
            const row = Math.floor(i / cols);
            const x = gridX + col * (cardW + gapX);
            const y = gridY + row * (cardH + gapY);
            const isWinner = i === winIdx;

            const enter = springAt(t, ts(0.12 + stagger(i, 0.08)), {damping: 18, stiffness: 150, fps});
            const baseScale = lerp(0.9, 1, clamp01(enter));
            const spotScale = isWinner ? lerp(1, 1.07, focus) : lerp(1, 0.94, focus);
            const spotOpacity = isWinner ? 1 : lerp(1, 0.28, focus);
            const tint = tints[(i * 2) % tints.length];

            return (
              <div key={i} style={{
                position: 'absolute',
                left: x,
                top: y,
                width: cardW,
                height: cardH,
                zIndex: isWinner ? 10 : 1,
                opacity: clamp01(enter * 1.8) * spotOpacity,
                transform: `translateY(${(1 - clamp01(enter)) * 28}px) scale(${baseScale * spotScale})`,
                transformOrigin: 'center center',
              }}>
                <div style={{
                  position: 'relative',
                  width: '100%',
                  height: '100%',
                  borderRadius: theme.radius.card,
                  backgroundColor: c.surface,
                  border: `${isWinner && focus > 0.05 ? (flat ? 2.5 : 3) : theme.hairline * 1.5}px solid ${isWinner && focus > 0.05 ? c.accent : c.line}`,
                  boxShadow: isWinner && focus > 0.1
                    ? (flat ? 'none' : `${theme.shadow}${theme.glow(c.accent) !== 'none' ? `, ${theme.glow(c.accent)}` : ''}`)
                    : theme.shadow,
                  padding: 20,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                  boxSizing: 'border-box',
                }}>
                  {/* Product visual thumbnail */}
                  <div style={{
                    position: 'relative',
                    height: 196,
                    borderRadius: theme.radius.small,
                    backgroundColor: c.surface2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                  }}>
                    {isWinner && (
                      <div style={{
                        position: 'absolute',
                        inset: 0,
                        backgroundColor: tint,
                        opacity: focus,
                      }} />
                    )}
                    <div style={{position: 'relative', zIndex: 1}}>
                      <ProductGlyph index={i} color={isWinner && focus > 0.45 ? c.bg : c.textMuted} />
                    </div>

                    {/* Winner metric pill */}
                    {isWinner && winnerMetric && badgeIn > 0.01 && (
                      <div style={{
                        position: 'absolute',
                        right: 12,
                        bottom: 12,
                        zIndex: 2,
                        padding: '7px 14px',
                        borderRadius: theme.radius.pill,
                        backgroundColor: c.bg,
                        border: `${theme.hairline * 1.5}px solid ${c.accent}`,
                        opacity: clamp01(badgeIn * 1.5),
                        transform: `scale(${lerp(0.75, 1, clamp01(badgeIn))})`,
                        ...font(theme, 'label', {fontSize: 18, color: c.accent, whiteSpace: 'nowrap'}),
                      }}>
                        {winnerMetric}
                      </div>
                    )}
                  </div>

                  {/* Title */}
                  <div style={font(theme, 'body', {
                    fontSize: 25,
                    fontWeight: 700,
                    color: c.text,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  })}>
                    {item.title}
                  </div>

                  {/* Rating + Price */}
                  <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto'}}>
                    <StarRow
                      rating={item.rating}
                      reviews={item.reviews}
                      color={isWinner ? c.accent : c.textMuted}
                      muted={c.textDim}
                      theme={theme}
                    />
                    <div style={font(theme, 'display', {fontSize: 30, color: c.text, fontVariantNumeric: 'tabular-nums'})}>
                      {item.price}
                    </div>
                  </div>
                </div>

                {/* Winner top badge overlapping top-left */}
                {isWinner && winnerBadge && badgeIn > 0.01 && (
                  <div style={{
                    position: 'absolute',
                    left: 20,
                    top: -18,
                    padding: '8px 18px',
                    borderRadius: theme.radius.pill,
                    backgroundColor: c.accent,
                    color: c.onAccent,
                    boxShadow: theme.shadow,
                    opacity: clamp01(badgeIn * 1.6),
                    transform: `translateY(${(1 - clamp01(badgeIn)) * 10}px) scale(${lerp(0.8, 1, clamp01(badgeIn))})`,
                    ...font(theme, 'label', {fontSize: 18, whiteSpace: 'nowrap'}),
                  }}>
                    {winnerBadge}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <SerpGridSpotlight
      theme={theme}
      heading="Search results"
      queryTag="insulated travel mug"
      winnerIndex={1}
      winnerBadge="Top Pick"
      winnerMetric="+42% CTR"
    />
  );
}
