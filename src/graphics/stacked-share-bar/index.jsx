import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeInOut, easeOutExpo, easeIn, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderLogo} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'stacked-share-bar',
  name: 'Stacked Share Bar',
  category: 'Data',
  kind: 'scene',
  purpose: 'One long bar stands for a whole (a total, or one big number), then fills segment by segment; each segment gets a flag with its logo, name and value sliding out from the bar. It makes "X is the size of Y + Z" or "this is where it all goes" tangible.',
  whenToUse: 'When you break a total into parts or size one thing against others: "revenue by channel", "where the ad budget goes", "your growth this year equals these three stores combined". Bring each flag in as you name it.',
  avoid: 'More than 5 segments, or slices under ~4% (their flags crowd). Exact data that needs an axis; use a bar chart instead.',
  durationInFrames: 180,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'title', type: 'string', default: "''", description: 'Optional heading, top-left (1-3 words).'},
    {name: 'total', type: '{label: string, value: number, display?: string}', default: '{}', description: 'The whole the bar stands for. display overrides the formatted value (e.g. "$1.24M").'},
    {name: 'segments', type: '{label: string, value: number, display?: string, logo?: src | ReactNode, highlight?: boolean}[]', default: '[]', description: 'Parts, filled left to right. Flags alternate above and below the bar. highlight paints that part in the accent.'},
    {name: 'restLabel', type: 'string', default: "''", description: 'Label for any unfilled remainder (when segments add up to less than the total).'},
    {name: 'showPercent', type: 'boolean', default: 'true', description: 'Share of the total printed inside wide-enough segments.'},
    {name: 'prefix', type: 'string', default: "''", description: 'e.g. "$".'},
    {name: 'suffix', type: 'string', default: "''", description: 'e.g. "K".'},
    {name: 'decimals', type: 'number', default: '0', description: 'Decimal places for formatted values.'},
    {name: 'stepGap', type: 'number', default: '0.6', description: 'Seconds between segments.'},
  ],
  sources: [{creator: 'PolyMatter', videoId: 't9PF8V132Y4', t: '1:58', seconds: 118, note: 'A tall bar grows on gridlines; coloured slices snap onto it and brand logos slide out from the bar edge with small pointer triangles (2:02, 2:10).'}],
};

const fmt = (v, d) => Number(v || 0).toLocaleString('en-US', {minimumFractionDigits: d, maximumFractionDigits: d});

export default function StackedShareBar({
  theme: th = 'studio', title = '', total = {}, segments = [], restLabel = '', showPercent = true,
  prefix = '', suffix = '', decimals = 0, stepGap = 0.6,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const s = useTimeScale(6);
  const glowy = theme.glow(c.accent) !== 'none';
  const tints = c.tints && c.tints.length ? c.tints : [c.surface2];
  // Stride through the tints so neighbours differ and the first (accent-like) tint is skipped.
  const tint = (i) => tints[(1 + 2 * i) % tints.length];
  const show = (x) => x.display ?? `${prefix}${fmt(x.value, decimals)}${suffix}`;

  const sum = segments.reduce((a, x) => a + Math.max(0, x.value || 0), 0);
  const whole = Math.max(total.value || 0, sum, 1e-9);

  // Geometry (1920x1080). Flags sit above / below; lower-right corner stays clear.
  const x0 = 190, x1 = 1640, W = x1 - x0;
  const barH = 150;
  const barY = (title ? 600 : 560) - barH / 2;
  const flagH = 92, flagGap = 34;

  // Timeline (design seconds).
  const bgIn = ramp(t, 0, s(0.35));
  const headIn = ramp(t, s(0.1), s(0.5));
  const track = ramp(t, s(0.25), s(0.7), easeInOut);
  const segAt = (i) => s(1.0 + i * Math.max(0.25, stepGap));
  const segDur = s(0.5);
  const exit = ramp(t, dur - 0.45, 0.42, easeIn);

  let acc = 0;
  const parts = segments.map((x, i) => {
    const a = acc / whole;
    acc += Math.max(0, x.value || 0);
    return {...x, i, a, b: acc / whole};
  });
  const restA = acc / whole;
  const restIn = ramp(t, segAt(segments.length) - s(0.1), s(0.4));

  // Flag x positions: centred on their segment, nudged apart so neighbours on
  // the same side never overlap, and kept inside the bar span.
  const wide = theme.displayWidth || 1;
  const flagW = (x) => Math.min(560, 70 + ((x.label || '').length * 20 + show(x).length * 22) * wide + (x.logo ? 70 : 38));
  const placed = parts.map((x) => ({...x, w: flagW(x), cx: x0 + W * (x.a + x.b) / 2, side: x.i % 2 ? 1 : -1}));
  [-1, 1].forEach((side) => {
    const row = placed.filter((x) => x.side === side);
    let edge = x0;
    row.forEach((x) => {
      const left = Math.max(edge, Math.min(x1 - x.w, x.cx - x.w / 2));
      x.left = left;
      edge = left + x.w + 24;
    });
    // Right-to-left pass: pull flags back inside the bar's right end.
    let limit = x1;
    for (let j = row.length - 1; j >= 0; j--) {
      row[j].left = Math.max(x0, Math.min(row[j].left, limit - row[j].w));
      limit = row[j].left - 24;
    }
  });

  const r = theme.radius.small;
  const pct = (x) => `${Math.round((x.b - x.a) * 100)}%`;

  return (
    <AbsoluteFill style={{opacity: bgIn * (1 - exit), filter: exit > 0 ? `blur(${exit * 8}px)` : 'none'}}>
      <SceneBackground theme={theme} />

      {title && (
        <div style={font(theme, 'display', {position: 'absolute', left: x0, top: 92, width: 1200, fontSize: 66, lineHeight: 1.05, color: c.text, opacity: headIn, transform: `translateY(${(1 - headIn) * 16}px)`, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'})}>{title}</div>
      )}

      {/* The whole: label + value, top-left of the bar's flag zone. */}
      {(total.label || total.value != null) && (
        <div style={{position: 'absolute', left: x0, top: barY - flagH - flagGap - 128, display: 'flex', alignItems: 'baseline', gap: 24, opacity: headIn}}>
          <div style={font(theme, 'display', {fontSize: 72, color: c.text, lineHeight: 1, whiteSpace: 'nowrap'})}>{total.value != null || total.display ? show(total) : ''}</div>
          <div style={font(theme, 'label', {fontSize: 28, color: c.textMuted, whiteSpace: 'nowrap'})}>{total.label}</div>
        </div>
      )}

      {/* Quarter gridlines behind the bar. */}
      {[0, 0.25, 0.5, 0.75, 1].map((g) => (
        <div key={g} style={{position: 'absolute', left: x0 + W * g, top: barY - 26, height: barH + 52, width: Math.max(1, theme.hairline), background: c.line, opacity: headIn * (g === 0 || g === 1 ? 1 : 0.6)}} />
      ))}

      {/* Track = the whole. */}
      <div style={{
        position: 'absolute', left: x0, top: barY, width: W * track, height: barH, borderRadius: r, overflow: 'hidden',
        background: c.surface2, border: `${Math.max(1, theme.hairline)}px solid ${c.line}`, boxShadow: theme.shadow,
      }}>
        {placed.map((x) => {
          const k = ramp(t, segAt(x.i), segDur, easeOutExpo);
          const left = W * x.a;
          const w = W * (x.b - x.a) * k;
          const fill = x.highlight ? c.accent : tint(x.i);
          const ink = x.highlight ? c.onAccent : c.bg;
          const pIn = ramp(t, segAt(x.i) + s(0.3), s(0.3));
          return (
            <div key={x.i} style={{
              position: 'absolute', left, top: 0, bottom: 0, width: w, background: fill,
              borderLeft: x.i ? `3px solid ${c.bg}` : 'none',
              boxShadow: x.highlight && glowy ? `inset 0 0 24px rgba(255,255,255,.35)` : 'none',
              display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
            }}>
              {showPercent && W * (x.b - x.a) > 120 && (
                <div style={font(theme, 'display', {fontSize: 52, color: ink, opacity: pIn, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', textShadow: 'none'})}>{pct(x)}</div>
              )}
            </div>
          );
        })}
        {restLabel && restA < 0.995 && (
          <div style={font(theme, 'label', {position: 'absolute', left: W * restA, right: 0, top: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, color: c.textMuted, opacity: restIn, whiteSpace: 'nowrap', overflow: 'hidden'})}>{restLabel}</div>
        )}
      </div>

      {/* Flags: slide out from the bar edge with a pointer to their segment. */}
      {placed.map((x) => {
        const at = segAt(x.i) + s(0.22);
        const k = springAt(t, at, {damping: 15, stiffness: 190, fps});
        const op = ramp(t, at, s(0.2));
        const above = x.side < 0;
        const top = above ? barY - flagGap - flagH : barY + barH + flagGap;
        const tipX = Math.max(x.left + 22, Math.min(x.left + x.w - 22, x.cx));
        const fill = x.highlight ? c.accent : c.surface;
        const textC = x.highlight ? c.onAccent : c.text;
        const sub = x.highlight ? c.onAccent : c.textMuted;
        const off = (1 - Math.min(1, k)) * (above ? 30 : -30);
        return (
          <div key={x.i} style={{position: 'absolute', left: 0, top: 0, opacity: op, transform: `translateY(${off}px)`}}>
            <svg width={30} height={16} style={{position: 'absolute', left: tipX - 15, top: above ? top + flagH - 1 : top - 15, overflow: 'visible'}}>
              <polygon points={above ? '0,0 30,0 15,15' : '0,16 30,16 15,1'} fill={fill} />
            </svg>
            <div style={{
              position: 'absolute', left: x.left + x.w / 2, top, width: 'max-content', maxWidth: x.w + 40, height: flagH, borderRadius: r, translate: '-50% 0',
              background: fill, border: x.highlight ? 'none' : `${Math.max(1, theme.hairline)}px solid ${c.line}`,
              boxShadow: x.highlight && glowy ? `0 0 26px ${c.accent}` : theme.shadow,
              display: 'flex', alignItems: 'center', gap: 18, padding: '0 24px', overflow: 'hidden',
              transform: `scale(${0.9 + 0.1 * Math.min(1.05, k)})`, transformOrigin: `${50 + ((tipX - x.cx) / x.w) * 100}% ${above ? '100%' : '0%'}`,
            }}>
              {x.logo ? (
                <div style={{width: 52, height: 52, flex: 'none', position: 'relative', borderRadius: Math.min(r, 10), overflow: 'hidden'}}><Media src={x.logo} fit="contain" /></div>
              ) : (
                <div style={{width: 20, height: 20, flex: 'none', borderRadius: theme.radius.pill > 10 ? 10 : 0, background: x.highlight ? c.onAccent : tint(x.i)}} />
              )}
              <div style={font(theme, 'body', {fontSize: 36, fontWeight: 700, color: textC, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0, flex: '0 1 auto'})}>{x.label}</div>
              <div style={font(theme, 'display', {fontSize: 36, color: sub, whiteSpace: 'nowrap', flex: 'none', paddingLeft: 4, fontVariantNumeric: 'tabular-nums'})}>{show(x)}</div>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  const th = resolveTheme(theme);
  const logo = (i) => <PlaceholderLogo index={i} size={52} radius={th.radius.small ? 0.26 : 0} />;
  return (
    <StackedShareBar
      theme={theme}
      title="Revenue by channel"
      total={{label: 'Q4 revenue', value: 1240, display: '$1.24M'}}
      prefix="$"
      suffix="K"
      segments={[
        {label: 'Marketplace', value: 680, logo: logo(1)},
        {label: 'Own store', value: 310, logo: logo(2), highlight: true},
        {label: 'Wholesale', value: 150, logo: logo(3)},
        {label: 'Social shop', value: 100, logo: logo(6)},
      ]}
    />
  );
}
